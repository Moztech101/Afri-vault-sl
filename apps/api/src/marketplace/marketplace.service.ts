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
const HOLD_HOURS = 48; // unconfirmed orders are released after this long

const r2 = (x: number) => Math.round(x * 100) / 100;

// TypeORM can return [rows, count] for UPDATE/DELETE ... RETURNING. Always get plain rows.
const rowsOf = (r: any): any[] =>
  Array.isArray(r) && r.length === 2 && Array.isArray(r[0]) && typeof r[1] === 'number' ? r[0] : r;

// Name of one unit, for receipts: "big bag", "small bag", "bag", "batta"
function unitLabel(crop: any, unit: string, size: number): string {
  if (unit === 'batta') return 'batta';
  if (String(crop || '').toLowerCase().includes('rice')) {
    if (size >= 50) return 'big bag';
    if (size <= 25) return 'small bag';
  }
  return 'bag';
}

const MARKET_PRICE = `(SELECT ph.price_per_kg FROM price_history ph
   WHERE lower(ph.crop_type) = lower(cs.crop_type) AND ph.price_type = 'wholesale'
   ORDER BY ph.recorded_at DESC LIMIT 1)`;

// Public listing: never includes what the company paid
const LISTING_SELECT = `
  SELECT cs.id, cs.crop_type, cs.variety, cs.net_weight_kg, cs.sell_unit, cs.unit_size,
         cs.list_price_per_unit, cs.min_order_units,
         FLOOR(cs.net_weight_kg / NULLIF(cs.unit_size, 0))::int AS units_available,
         (cs.list_price_per_unit / NULLIF(cs.unit_size, 0)) AS price_per_base,
         COALESCE(cs.grade, r.quality_grade) AS grade, r.moisture_level, cs.description, cs.created_at,
         w.warehouse_name, w.location AS warehouse_location,
         (cs.product_image IS NOT NULL OR
           CASE WHEN jsonb_typeof(r.crop_images) = 'array' THEN jsonb_array_length(r.crop_images) ELSE 0 END > 0) AS has_photo,
         ${MARKET_PRICE} AS market_price
  FROM company_stock cs
  LEFT JOIN warehouses w ON cs.warehouse_id::text = w.id::text
  LEFT JOIN intake_receipts r ON cs.receipt_id::text = r.id::text
`;

const LISTED_WHERE = `cs.status = 'in_stock' AND cs.listed = true AND cs.list_price_per_unit > 0
  AND cs.unit_size > 0 AND cs.net_weight_kg >= cs.unit_size`;

@Injectable()
export class MarketplaceService {
  constructor(private readonly ds: DataSource) {}

  // ---------- who is asking ----------

  private async requireAdmin(adminId?: string) {
    if (!adminId) throw new ForbiddenException('Admin sign-in required');
    const rows = await this.ds.query(`SELECT id FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    if (!rows.length) throw new ForbiddenException('Admin sign-in required');
  }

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

  // ---------- orders that were never confirmed are released automatically ----------

  private async releaseExpired() {
    try {
      const old = await this.ds.query(
        `SELECT id FROM buyer_purchases
         WHERE status = 'pending' AND created_at < NOW() - INTERVAL '${HOLD_HOURS} hours' LIMIT 50`,
      );
      for (const o of old) {
        await this.cancelCore(String(o.id), 'expired').catch(() => false);
      }
    } catch {
      // never block browsing because of cleanup
    }
  }

  // Cancel a pending order and put its stock back on sale
  private async cancelCore(id: string, newStatus: 'cancelled' | 'expired'): Promise<boolean> {
    return this.ds.transaction(async (m) => {
      const upd = rowsOf(
        await m.query(
          `UPDATE buyer_purchases SET status = $2 WHERE id::text = $1 AND status = 'pending' RETURNING stock_id`,
          [id, newStatus],
        ),
      );
      if (!upd.length) return false;

      const stockId = String(upd[0].stock_id);
      const found = rowsOf(
        await m.query(
          `SELECT id, status, net_weight_kg, total_purchase_cost, parent_stock_id
           FROM company_stock WHERE id::text = $1 FOR UPDATE`,
          [stockId],
        ),
      );
      const child = found[0];
      if (!child || child.status !== 'reserved') return true;

      if (child.parent_stock_id) {
        const parents = rowsOf(
          await m.query(
            `SELECT id FROM company_stock WHERE id::text = $1 AND status = 'in_stock' FOR UPDATE`,
            [String(child.parent_stock_id)],
          ),
        );
        if (parents.length) {
          // Join the weight back onto the original lot
          await m.query(
            `UPDATE company_stock
             SET net_weight_kg = net_weight_kg + $1,
                 total_purchase_cost = COALESCE(total_purchase_cost, 0) + COALESCE($2, 0)
             WHERE id::text = $3`,
            [child.net_weight_kg, child.total_purchase_cost, String(child.parent_stock_id)],
          );
          await m.query('SAVEPOINT remove_child');
          try {
            await m.query(`DELETE FROM company_stock WHERE id::text = $1`, [stockId]);
          } catch {
            await m.query('ROLLBACK TO SAVEPOINT remove_child');
            await m.query(
              `UPDATE company_stock SET net_weight_kg = 0, total_purchase_cost = 0, status = 'cancelled', listed = false
               WHERE id::text = $1`,
              [stockId],
            );
          }
          return true;
        }
      }
      // No parent to merge into: the reserved lot simply goes back on sale
      await m.query(`UPDATE company_stock SET status = 'in_stock', listed = true WHERE id::text = $1`, [stockId]);
      return true;
    });
  }

  // ---------- public ----------

  async listings(q: any) {
    await this.releaseExpired();
    const where = [LISTED_WHERE];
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
      price_asc: 'price_per_base ASC',
      price_desc: 'price_per_base DESC',
      weight_desc: 'cs.net_weight_kg DESC',
      newest: 'cs.created_at DESC',
    };
    const orderBy = orders[String(q?.sort)] || orders.newest;
    return this.ds.query(`${LISTING_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT 200`, params);
  }

  async listing(id: string) {
    const rows = await this.ds.query(`${LISTING_SELECT} WHERE cs.id::text = $1 AND ${LISTED_WHERE}`, [id]);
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

  // ---------- public, no account: leaves a lead for the team to call ----------

  async guestOrder(body: any) {
    if (body?.website) return { ok: true }; // hidden field: bots fill it in

    const name = String(body?.name ?? '').trim().slice(0, 100);
    const phone = String(body?.phone ?? '').trim().slice(0, 30);
    if (name.length < 2) throw new BadRequestException('Please enter your name');
    if (phone.replace(/\D/g, '').length < 8) throw new BadRequestException('Please enter a valid phone number');

    const recent = await this.ds.query(
      `SELECT COUNT(*)::int AS n FROM buyer_leads
       WHERE source = 'marketplace' AND phone = $1 AND created_at > NOW() - INTERVAL '1 hour'`,
      [phone],
    );
    if (recent[0].n >= 3) throw new BadRequestException('Too many requests. Please try again later.');

    const units = Math.max(1, Math.floor(Number(body?.units) || 1));
    let crop: string | null = null;
    let text = `Marketplace request from ${name}.`;
    let kg: number | null = null;

    if (body?.stockId) {
      const rows = await this.ds.query(
        `SELECT crop_type, sell_unit, unit_size FROM company_stock WHERE id::text = $1`,
        [String(body.stockId)],
      );
      if (rows.length) {
        const s = rows[0];
        const size = Number(s.unit_size) || 0;
        crop = s.crop_type;
        kg = size ? units * size : null;
        const label = unitLabel(s.crop_type, s.sell_unit, size);
        text = `Wants ${units} ${label}${units === 1 ? '' : 's'}${size ? ` (${size} ${s.sell_unit === 'batta' ? 'L' : 'kg'} each)` : ''} of ${s.crop_type}.`;
      }
    }
    const note = String(body?.message ?? '').trim().slice(0, 300);
    if (note) text += ` Note: ${note}`;

    await this.ds.query(
      `INSERT INTO buyer_leads (name, phone, crop_type, quantity_kg, message, source)
       VALUES ($1, $2, $3, $4, $5, 'marketplace')`,
      [name, phone, crop, kg, text],
    );
    return { ok: true };
  }

  // ---------- buyer: place an order for some bags of a lot ----------

  async createOrder(authHeader: string | undefined, body: any) {
    const buyerId = this.buyerIdFromToken(authHeader);
    const stockId = String(body?.stockId || '').trim();
    const units = Math.floor(Number(body?.units));
    if (!stockId) throw new BadRequestException('Choose a lot to buy');
    if (!isFinite(units) || units < 1) throw new BadRequestException('Choose how many to buy');

    await this.releaseExpired();

    const buyers = await this.ds.query(`SELECT id, status FROM buyer_accounts WHERE id::text = $1 LIMIT 1`, [buyerId]);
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
      const found = rowsOf(
        await m.query(`SELECT * FROM company_stock WHERE id::text = $1 FOR UPDATE`, [stockId]),
      );
      const lot = found[0];
      if (!lot || lot.status !== 'in_stock' || !lot.listed) {
        throw new ConflictException('Sorry, this lot was just taken or is no longer for sale.');
      }

      const size = Number(lot.unit_size) || 0;
      const priceUnit = Number(lot.list_price_per_unit) || 0;
      const net = Number(lot.net_weight_kg) || 0;
      if (size <= 0 || priceUnit <= 0) throw new ConflictException('This lot is not priced yet.');

      const available = Math.floor(net / size);
      if (available < 1) throw new ConflictException('Sorry, this lot was just taken.');
      if (units > available) {
        throw new ConflictException(`Only ${available} left in this lot. Please choose a smaller number.`);
      }
      const minUnits = Math.max(1, Number(lot.min_order_units) || 1);
      if (units < Math.min(minUnits, available)) {
        throw new BadRequestException(`The minimum order for this lot is ${minUnits}.`);
      }

      const qty = units * size; // kg (or litres for palm oil)
      const remaining = net - qty;
      const costPerBase =
        Number(lot.purchase_price_per_kg) || (net > 0 ? (Number(lot.total_purchase_cost) || 0) / net : 0);

      // The ordered part becomes its own reserved lot, so Trading and profit stay correct
      let orderStockId = String(lot.id);
      if (remaining > 0.0001) {
        const newCost = costPerBase > 0 ? r2(costPerBase * remaining) : lot.total_purchase_cost;
        await m.query(`UPDATE company_stock SET net_weight_kg = $1, total_purchase_cost = $2 WHERE id::text = $3`, [
          remaining, newCost, String(lot.id),
        ]);
        const child = rowsOf(
          await m.query(
            `INSERT INTO company_stock
               (crop_type, variety, net_weight_kg, purchase_price_per_kg, total_purchase_cost, status,
                warehouse_id, receipt_id, product_image, listed, list_price_per_unit, sell_unit, unit_size,
                grade, description, parent_stock_id)
             VALUES ($1, $2, $3, $4, $5, 'reserved', $6, $7, $8, false, $9, $10, $11, $12, $13, $14)
             RETURNING id`,
            [
              lot.crop_type, lot.variety, qty, lot.purchase_price_per_kg,
              costPerBase > 0 ? r2(costPerBase * qty) : null,
              lot.warehouse_id, lot.receipt_id, lot.product_image,
              priceUnit, lot.sell_unit, size, lot.grade, lot.description, String(lot.id),
            ],
          ),
        );
        orderStockId = String(child[0].id);
      } else {
        await m.query(`UPDATE company_stock SET status = 'reserved', listed = false WHERE id::text = $1`, [String(lot.id)]);
      }

      const subtotal = r2(units * priceUnit);
      const commission = r2((subtotal * COMMISSION) / 100);
      const total = r2(subtotal + commission);
      const pricePerBase = Math.round((priceUnit / size) * 10000) / 10000;
      const label = unitLabel(lot.crop_type, lot.sell_unit, size);
      const receiptNo = `AV-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;

      const ins = rowsOf(
        await m.query(
          `INSERT INTO buyer_purchases
             (buyer_account_id, stock_id, crop_type, variety, quantity_kg, price_per_kg, subtotal,
              commission_percent, commission_amount, total_paid, receipt_number, status,
              units, unit_label, unit_size, price_per_unit)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending', $12, $13, $14, $15)
           RETURNING id, receipt_number, verify_code, total_paid`,
          [
            buyerId, orderStockId, lot.crop_type, lot.variety, qty, pricePerBase, subtotal,
            COMMISSION, commission, total, receiptNo, units, label, size, priceUnit,
          ],
        ),
      );

      return {
        ok: true,
        receiptNumber: ins[0].receipt_number,
        verifyCode: ins[0].verify_code,
        total: Number(ins[0].total_paid),
        crop: lot.crop_type,
        units,
        unitLabel: label,
        unitSize: size,
        baseUnit: lot.sell_unit === 'batta' ? 'L' : 'kg',
      };
    });
  }

  // ---------- admin ----------

  async adminItems(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(`
      SELECT cs.id, cs.crop_type, cs.variety, cs.net_weight_kg, cs.purchase_price_per_kg, cs.total_purchase_cost,
             cs.status, cs.listed, cs.sell_unit, cs.unit_size, cs.list_price_per_unit, cs.min_order_units,
             cs.grade, cs.description, cs.created_at, r.moisture_level,
             w.warehouse_name, ${MARKET_PRICE} AS market_price
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id::text = w.id::text
      LEFT JOIN intake_receipts r ON cs.receipt_id::text = r.id::text
      WHERE cs.status = 'in_stock'
      ORDER BY cs.created_at DESC
    `);
  }

  async adminUpdateItem(adminId: string | undefined, id: string, body: any) {
    await this.requireAdmin(adminId);
    const listed = !!body?.listed;
    const cropType = String(body?.cropType ?? '').trim().slice(0, 60);
    const sellUnit = String(body?.sellUnit || 'bag');
    if (!['bag', 'batta'].includes(sellUnit)) throw new BadRequestException('Sell by bag or batta');

    const size = Number(body?.unitSize);
    if (!isFinite(size) || size <= 0 || size > 1000) throw new BadRequestException('Enter the size printed on the bag');

    const rawPrice = body?.listPricePerUnit;
    const price = rawPrice === '' || rawPrice === null || rawPrice === undefined ? null : Number(rawPrice);
    if (price !== null && (!isFinite(price) || price < 0)) throw new BadRequestException('Enter a valid price');
    if (listed && !(price && price > 0)) throw new BadRequestException('Set a price before listing');

    const minUnits = Math.max(1, Math.floor(Number(body?.minOrderUnits) || 1));
    const grade = String(body?.grade ?? '').trim().slice(0, 40) || null;
    const description = String(body?.description ?? '').trim().slice(0, 500) || null;

    const lots = await this.ds.query(
      `SELECT net_weight_kg, crop_type FROM company_stock WHERE id::text = $1 AND status = 'in_stock'`,
      [id],
    );
    if (!lots.length) throw new NotFoundException('Stock item not found');
    if (listed && !cropType && !lots[0].crop_type) throw new BadRequestException('Choose the crop first');
    if (listed && Number(lots[0].net_weight_kg) < size) {
      throw new BadRequestException('This lot is smaller than one bag. Check the bag size.');
    }

    await this.ds.query(
      `UPDATE company_stock
       SET listed = $1, sell_unit = $2, unit_size = $3, list_price_per_unit = $4, min_order_units = $5,
           list_price_per_kg = $6, grade = $7, description = $8,
           crop_type = COALESCE(NULLIF($10, ''), crop_type)
       WHERE id::text = $9 AND status = 'in_stock'`,
      [listed, sellUnit, size, price, minUnits, price !== null ? price / size : null, grade, description, id, cropType],
    );
    return { ok: true };
  }

  async adminOrders(adminId?: string) {
    await this.requireAdmin(adminId);
    await this.releaseExpired();
    return this.ds.query(`
      SELECT bp.id, bp.receipt_number, bp.crop_type, bp.variety, bp.quantity_kg, bp.price_per_kg,
             bp.subtotal, bp.commission_amount, bp.total_paid, bp.status, bp.created_at, bp.paid_at, bp.stock_id,
             bp.units, bp.unit_label, bp.unit_size,
             ba.company_name, ba.contact_person, ba.phone, ba.email
      FROM buyer_purchases bp
      LEFT JOIN buyer_accounts ba ON bp.buyer_account_id::text = ba.id::text
      ORDER BY bp.created_at DESC LIMIT 200
    `);
  }

  async adminConfirmOrder(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    return this.ds.transaction(async (m) => {
      const upd = rowsOf(
        await m.query(
          `UPDATE buyer_purchases SET status = 'completed', paid_at = NOW()
           WHERE id::text = $1 AND status = 'pending'
           RETURNING stock_id, price_per_kg, buyer_account_id`,
          [id],
        ),
      );
      if (!upd.length) throw new NotFoundException('Order not found or already handled');
      const o = upd[0];

      // Marking it sold also records the price on the Price Board (database trigger)
      await m.query(
        `UPDATE company_stock SET status = 'sold', selling_price_per_kg = $1, sale_date = NOW() WHERE id::text = $2`,
        [o.price_per_kg, String(o.stock_id)],
      );

      // Link the sold lot to the buyer, the same way Trading does
      await m.query('SAVEPOINT link_buyer');
      try {
        await m.query(`UPDATE company_stock SET buyer_id = $1 WHERE id::text = $2`, [
          o.buyer_account_id, String(o.stock_id),
        ]);
      } catch {
        await m.query('ROLLBACK TO SAVEPOINT link_buyer');
      }
      return { ok: true };
    });
  }

  async adminCancelOrder(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    const done = await this.cancelCore(id, 'cancelled');
    if (!done) throw new NotFoundException('Order not found or already handled');
    return { ok: true };
  }
}
