import {
  Injectable, BadRequestException, ForbiddenException, NotFoundException,
  UnauthorizedException, ConflictException,
} from '@nestjs/common';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { DataSource } from 'typeorm';

// Set MARKET_COMMISSION_PERCENT in Render to charge a commission. Default is 0.
const envPct = Number(process.env.MARKET_COMMISSION_PERCENT);
const COMMISSION = isFinite(envPct) && envPct >= 0 ? envPct : 0;
const MAX_PENDING_PER_BUYER = 5;

const MARKET_PRICE = `(SELECT ph.price_per_kg FROM price_history ph
   WHERE lower(ph.crop_type) = lower(cs.crop_type) AND ph.price_type = 'wholesale'
   ORDER BY ph.recorded_at DESC LIMIT 1)`;

// Public listing: never includes what the company paid
const LISTING_SELECT = `
  SELECT cs.id, cs.crop_type, cs.variety, cs.net_weight_kg, cs.list_price_per_kg,
         COALESCE(cs.grade, r.quality_grade) AS grade, r.moisture_level, cs.description, cs.created_at,
         w.warehouse_name, w.location AS warehouse_location,
         (cs.product_image IS NOT NULL OR
           CASE WHEN jsonb_typeof(r.crop_images) = 'array' THEN jsonb_array_length(r.crop_images) ELSE 0 END > 0) AS has_photo,
         ${MARKET_PRICE} AS market_price
  FROM company_stock cs
  LEFT JOIN warehouses w ON cs.warehouse_id::text = w.id::text
  LEFT JOIN intake_receipts r ON cs.receipt_id::text = r.id::text
`;

@Injectable()
export class MarketplaceService {
  constructor(private readonly ds: DataSource) {}

  // ---------- who is asking ----------

  private async requireAdmin(adminId?: string) {
    if (!adminId) throw new ForbiddenException('Admin sign-in required');
    const rows = await this.ds.query(`SELECT id FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    if (!rows.length) throw new ForbiddenException('Admin sign-in required');
  }

  // Same signed-token scheme the buyer receipts sign-in uses
  private secret() {
    const base = process.env.AUTH_SECRET || process.env.JWT_SECRET || process.env.DATABASE_URL || 'agrivault-sl';
    return createHash('sha256').update(String(base)).digest('hex');
  }

  private buyerIdFromToken(header?: string): string {
    const bad = () => new UnauthorizedException('Please sign in again');
    const token = String(header || '').replace(/^Bearer\s+/i, '').trim();
    const parts = token.split('.');
    if (parts.length !== 3) throw bad();
    const [who, exp, sig] = parts;
    const expected = createHmac('sha256', this.secret()).update(`${who}.${exp}`).digest('hex');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b) || Number(exp) < Date.now()) throw bad();
    const [kind, id] = who.split(':');
    if (kind !== 'buyer' || !id) throw bad();
    return id;
  }

  // ---------- public ----------

  async listings(q: any) {
    const where = [`cs.status = 'in_stock'`, `cs.listed = true`, `cs.list_price_per_kg > 0`];
    const params: any[] = [];
    if (q?.crop) {
      params.push(String(q.crop).toLowerCase());
      where.push(`lower(cs.crop_type) = $${params.length}`);
    }
    if (q?.search) {
      params.push(`%${String(q.search).toLowerCase()}%`);
      where.push(`lower(COALESCE(cs.crop_type,'') || ' ' || COALESCE(cs.variety,'')) LIKE $${params.length}`);
    }
    const orders: Record<string, string> = {
      price_asc: 'cs.list_price_per_kg ASC',
      price_desc: 'cs.list_price_per_kg DESC',
      weight_desc: 'cs.net_weight_kg DESC',
      newest: 'cs.created_at DESC',
    };
    const orderBy = orders[String(q?.sort)] || orders.newest;
    return this.ds.query(`${LISTING_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT 200`, params);
  }

  async listing(id: string) {
    const rows = await this.ds.query(
      `${LISTING_SELECT} WHERE cs.id::text = $1 AND cs.status = 'in_stock' AND cs.listed = true`,
      [id],
    );
    if (!rows.length) throw new NotFoundException('This lot is no longer available');
    return rows[0];
  }

  private firstImage(imgs: any): string | null {
    if (!Array.isArray(imgs) || !imgs.length) return null;
    const x = imgs[0];
    if (typeof x === 'string') return x;
    return x?.url || x?.src || x?.data || null;
  }

  async photoSource(id: string): Promise<string | null> {
    const rows = await this.ds.query(
      `SELECT cs.product_image, r.crop_images
       FROM company_stock cs
       LEFT JOIN intake_receipts r ON cs.receipt_id::text = r.id::text
       WHERE cs.id::text = $1 AND cs.listed = true`,
      [id],
    );
    if (!rows.length) return null;
    return rows[0].product_image || this.firstImage(rows[0].crop_images);
  }

  // ---------- buyer: place an order for a whole lot ----------

  async createOrder(authHeader: string | undefined, body: any) {
    const buyerId = this.buyerIdFromToken(authHeader);
    const stockId = String(body?.stockId || '').trim();
    if (!stockId) throw new BadRequestException('Choose a lot to buy');

    const buyers = await this.ds.query(
      `SELECT id, status FROM buyer_accounts WHERE id::text = $1 LIMIT 1`,
      [buyerId],
    );
    if (!buyers.length) throw new UnauthorizedException('Please sign in again');
    if (String(buyers[0].status).toLowerCase() === 'suspended') {
      throw new ForbiddenException('This buyer account is suspended. Please contact AgriVault.');
    }

    const pending = await this.ds.query(
      `SELECT COUNT(*)::int AS n FROM buyer_purchases WHERE buyer_account_id::text = $1 AND status = 'pending'`,
      [buyerId],
    );
    if (pending[0].n >= MAX_PENDING_PER_BUYER) {
      throw new BadRequestException('You have several orders waiting for confirmation. Please wait for AgriVault to confirm them first.');
    }

    return this.ds.transaction(async (m) => {
      // Reserve the lot. Only one buyer can win this update.
      const lot = await m.query(
        `UPDATE company_stock SET status = 'reserved'
         WHERE id::text = $1 AND status = 'in_stock' AND listed = true AND list_price_per_kg > 0
         RETURNING id, crop_type, variety, net_weight_kg, list_price_per_kg`,
        [stockId],
      );
      if (!lot.length) throw new ConflictException('Sorry, this lot was just taken or is no longer for sale.');

      const s = lot[0];
      const kg = Number(s.net_weight_kg) || 0;
      const price = Number(s.list_price_per_kg) || 0;
      const subtotal = Math.round(kg * price);
      const commission = Math.round((subtotal * COMMISSION) / 100);
      const total = subtotal + commission;
      const receiptNo = `AV-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;

      const ins = await m.query(
        `INSERT INTO buyer_purchases
           (buyer_account_id, stock_id, crop_type, variety, quantity_kg, price_per_kg,
            subtotal, commission_percent, commission_amount, total_paid, receipt_number, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')
         RETURNING id, receipt_number, verify_code, total_paid`,
        [buyerId, s.id, s.crop_type, s.variety, kg, price, subtotal, COMMISSION, commission, total, receiptNo],
      );

      return {
        ok: true,
        receiptNumber: ins[0].receipt_number,
        verifyCode: ins[0].verify_code,
        total: Number(ins[0].total_paid),
        crop: s.crop_type,
        kg,
      };
    });
  }

  // ---------- admin ----------

  async adminItems(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(`
      SELECT cs.id, cs.crop_type, cs.variety, cs.net_weight_kg, cs.purchase_price_per_kg, cs.total_purchase_cost,
             cs.status, cs.listed, cs.list_price_per_kg, cs.grade, cs.description, cs.created_at,
             w.warehouse_name, ${MARKET_PRICE} AS market_price
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id::text = w.id::text
      WHERE cs.status IN ('in_stock', 'reserved')
      ORDER BY cs.created_at DESC
    `);
  }

  async adminUpdateItem(adminId: string | undefined, id: string, body: any) {
    await this.requireAdmin(adminId);
    const listed = !!body?.listed;
    const raw = body?.listPricePerKg;
    const price = raw === '' || raw === null || raw === undefined ? null : Number(raw);
    if (price !== null && (!isFinite(price) || price < 0)) throw new BadRequestException('Enter a valid price');
    if (listed && !(price && price > 0)) throw new BadRequestException('Set a price per kg before listing');
    const grade = String(body?.grade ?? '').trim() || null;
    const description = String(body?.description ?? '').trim().slice(0, 500) || null;

    const rows = await this.ds.query(
      `UPDATE company_stock SET listed = $1, list_price_per_kg = $2, grade = $3, description = $4
       WHERE id::text = $5 AND status IN ('in_stock', 'reserved') RETURNING id`,
      [listed, price, grade, description, id],
    );
    if (!rows.length) throw new NotFoundException('Stock item not found');
    return { ok: true };
  }

  async adminOrders(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(`
      SELECT bp.id, bp.receipt_number, bp.crop_type, bp.variety, bp.quantity_kg, bp.price_per_kg,
             bp.subtotal, bp.commission_amount, bp.total_paid, bp.status, bp.created_at, bp.paid_at, bp.stock_id,
             ba.company_name, ba.contact_person, ba.phone, ba.email
      FROM buyer_purchases bp
      LEFT JOIN buyer_accounts ba ON bp.buyer_account_id::text = ba.id::text
      ORDER BY bp.created_at DESC LIMIT 200
    `);
  }

  async adminConfirmOrder(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    return this.ds.transaction(async (m) => {
      const rows = await m.query(
        `UPDATE buyer_purchases SET status = 'completed', paid_at = NOW()
         WHERE id::text = $1 AND status = 'pending'
         RETURNING stock_id, price_per_kg`,
        [id],
      );
      if (!rows.length) throw new NotFoundException('Order not found or already handled');
      await m.query(
        `UPDATE company_stock SET status = 'sold', selling_price_per_kg = $1, sale_date = NOW()
         WHERE id::text = $2`,
        [rows[0].price_per_kg, String(rows[0].stock_id)],
      );
      return { ok: true };
    });
  }

  async adminCancelOrder(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    return this.ds.transaction(async (m) => {
      const rows = await m.query(
        `UPDATE buyer_purchases SET status = 'cancelled'
         WHERE id::text = $1 AND status = 'pending' RETURNING stock_id`,
        [id],
      );
      if (!rows.length) throw new NotFoundException('Order not found or already handled');
      // Put the lot back on sale
      await m.query(
        `UPDATE company_stock SET status = 'in_stock' WHERE id::text = $1 AND status = 'reserved'`,
        [String(rows[0].stock_id)],
      );
      return { ok: true };
    });
  }
  }
