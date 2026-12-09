import {
  Injectable, BadRequestException, ForbiddenException, NotFoundException,
  UnauthorizedException, ConflictException,
} from '@nestjs/common';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { DataSource } from 'typeorm';
import { FxService } from './fx.service';

// Set MARKET_COMMISSION_PERCENT in Render to charge a commission. Default is 0.
const envPct = Number(process.env.MARKET_COMMISSION_PERCENT);
const COMMISSION = isFinite(envPct) && envPct >= 0 ? envPct : 0;
const MAX_PENDING_ORDERS = 5; // unpaid orders (each cart counts once) per buyer
const MAX_CART_LINES = 10;
const CURRENCY_CODES = ['SLE', 'USD', 'NGN', 'GHS', 'XOF', 'GMD', 'LRD', 'GNF', 'EUR', 'GBP'];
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
         left(md5(cs.product_image), 8) AS photo_v,
         ${MARKET_PRICE} AS market_price
  FROM company_stock cs
  LEFT JOIN warehouses w ON cs.warehouse_id::text = w.id::text
  LEFT JOIN intake_receipts r ON cs.receipt_id::text = r.id::text
`;

const LISTED_WHERE = `cs.status = 'in_stock' AND cs.listed = true AND cs.list_price_per_unit > 0
  AND cs.unit_size > 0 AND cs.net_weight_kg >= cs.unit_size`;

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly ds: DataSource,
    private readonly fx: FxService,
  ) {}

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
    return this.ds.transaction(async (m: any) => {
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

  // ---------- settings the public page needs: how to pay, how to reach us ----------

  private async contactInfo() {
    const out: any = { whatsapp: '', phone: '', email: '' };
    try {
      const rows = await this.ds.query(`SELECT key, value FROM market_settings`);
      rows.forEach((r: any) => {
        if (r.key === 'contact_whatsapp') out.whatsapp = r.value || '';
        if (r.key === 'contact_phone') out.phone = r.value || '';
        if (r.key === 'contact_email') out.email = r.value || '';
      });
    } catch {
      // table not created yet
    }
    return out;
  }

  private splitCurrencies(text: any): string[] {
    return String(text || 'SLE')
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((s) => s);
  }

  async config() {
    let methods: any[] = [];
    try {
      methods = await this.ds.query(
        `SELECT code, label, kind, currencies FROM payment_methods WHERE enabled = true ORDER BY sort_order, label`,
      );
    } catch {
      methods = [];
    }
    return {
      methods: methods.map((m) => ({
        code: m.code,
        label: m.label,
        kind: m.kind,
        currencies: this.splitCurrencies(m.currencies),
      })),
      contact: await this.contactInfo(),
    };
  }

  // How many of this currency is one NLe worth
  private async currencyPerNle(code: string): Promise<number> {
    try {
      const r: any = await this.fx.rates();
      const sle = Number(r.sle_per_usd);
      const cur = Number(r.rates && r.rates[code]);
      if (sle > 0 && cur > 0) return cur / sle;
    } catch {
      // fall through
    }
    throw new BadRequestException('That currency is not available right now. Please pay in NLe.');
  }

  // ---------- buyer: place an order for one or more lots (a cart) ----------

  async createOrder(authHeader: string | undefined, body: any) {
    const buyerId = this.buyerIdFromToken(authHeader);

    // Cart lines (the old single-lot shape still works)
    const rawItems: any[] =
      Array.isArray(body?.items) && body.items.length ? body.items : [{ stockId: body?.stockId, units: body?.units }];
    const lines: { stockId: string; units: number }[] = [];
    for (const it of rawItems) {
      const stockId = String(it?.stockId || '').trim();
      const units = Math.floor(Number(it?.units));
      if (!stockId) throw new BadRequestException('Choose a lot to buy');
      if (!isFinite(units) || units < 1) throw new BadRequestException('Choose how many to buy');
      const same = lines.find((l) => l.stockId === stockId);
      if (same) same.units += units;
      else lines.push({ stockId, units });
    }
    if (lines.length > MAX_CART_LINES) {
      throw new BadRequestException(`You can order up to ${MAX_CART_LINES} different lots at once`);
    }

    // How they will pay, and in which currency
    let methods: any[] = [];
    try {
      methods = await this.ds.query(`SELECT * FROM payment_methods WHERE enabled = true ORDER BY sort_order`);
    } catch {
      methods = [];
    }
    if (!methods.length) {
      methods = [{ code: 'cash', label: 'Cash at the warehouse', kind: 'cash', currencies: 'SLE', instructions: '' }];
    }
    const wanted = String(body?.paymentMethod || '').trim();
    const method = methods.find((m) => m.code === wanted) || (!wanted && methods.length === 1 ? methods[0] : null);
    if (!method) throw new BadRequestException('Choose how you will pay');
    const allowed = this.splitCurrencies(method.currencies);
    const currency = String(body?.currency || allowed[0] || 'SLE').toUpperCase();
    if (!CURRENCY_CODES.includes(currency) || !allowed.includes(currency)) {
      throw new BadRequestException(`${method.label} cannot be paid in ${currency}`);
    }
    const rate = currency === 'SLE' ? 1 : await this.currencyPerNle(currency);

    await this.releaseExpired();

    const buyers = await this.ds.query(`SELECT id, status FROM buyer_accounts WHERE id::text = $1 LIMIT 1`, [buyerId]);
    if (!buyers.length) throw new UnauthorizedException('Please sign in again');
    if (String(buyers[0].status).toLowerCase() === 'suspended') {
      throw new ForbiddenException('This buyer account is suspended. Please contact AgriVault.');
    }

    const pending = await this.ds.query(
      `SELECT COUNT(DISTINCT COALESCE(order_group, id::text))::int AS n
       FROM buyer_purchases WHERE buyer_account_id::text = $1 AND status = 'pending'`,
      [buyerId],
    );
    if (pending[0].n >= MAX_PENDING_ORDERS) {
      throw new BadRequestException('You have several orders waiting for payment. Please complete those first.');
    }

    const group = `G${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;

    return this.ds.transaction(async (m: any) => {
      const items: any[] = [];
      for (let i = 0; i < lines.length; i++) {
        items.push(await this.reserveLine(m, buyerId, lines[i], i, group, method.code, currency, rate));
      }
      const total = r2(items.reduce((sum, x) => sum + x.total, 0));
      return {
        ok: true,
        orderGroup: group,
        items,
        total,
        payCurrency: currency,
        payAmount: r2(total * rate),
        rate,
        method: {
          code: method.code,
          label: method.label,
          kind: method.kind,
          instructions: method.instructions || '',
          accountName: method.account_name || '',
          accountNumber: method.account_number || '',
        },
      };
    });
  }

  // Reserve one lot (or part of it) for the buyer
  private async reserveLine(
    m: any, buyerId: string, line: { stockId: string; units: number }, index: number,
    group: string, methodCode: string, currency: string, rate: number,
  ) {
    const units = line.units;
    const found = rowsOf(await m.query(`SELECT * FROM company_stock WHERE id::text = $1 FOR UPDATE`, [line.stockId]));
    const lot = found[0];
    if (!lot || lot.status !== 'in_stock' || !lot.listed) {
      throw new ConflictException('Sorry, one of the lots was just taken or is no longer for sale.');
    }

    const name = `${lot.crop_type || 'This lot'}`;
    const size = Number(lot.unit_size) || 0;
    const priceUnit = Number(lot.list_price_per_unit) || 0;
    const net = Number(lot.net_weight_kg) || 0;
    if (size <= 0 || priceUnit <= 0) throw new ConflictException(`${name} is not priced yet.`);

    const available = Math.floor(net / size);
    if (available < 1) throw new ConflictException(`Sorry, ${name} was just taken.`);
    if (units > available) {
      throw new ConflictException(`Only ${available} of ${name} left. Please choose a smaller number.`);
    }
    const minUnits = Math.max(1, Number(lot.min_order_units) || 1);
    if (units < Math.min(minUnits, available)) {
      throw new BadRequestException(`The minimum order for ${name} is ${minUnits}.`);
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
    const receiptNo = `AV-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}${index}`;

    const ins = rowsOf(
      await m.query(
        `INSERT INTO buyer_purchases
           (buyer_account_id, stock_id, crop_type, variety, quantity_kg, price_per_kg, subtotal,
            commission_percent, commission_amount, total_paid, receipt_number, status,
            units, unit_label, unit_size, price_per_unit,
            order_group, payment_method, pay_currency, pay_amount, fx_rate)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending', $12, $13, $14, $15, $16, $17, $18, $19, $20)
         RETURNING id, receipt_number, verify_code, total_paid`,
        [
          buyerId, orderStockId, lot.crop_type, lot.variety, qty, pricePerBase, subtotal,
          COMMISSION, commission, total, receiptNo, units, label, size, priceUnit,
          group, methodCode, currency, r2(total * rate), rate,
        ],
      ),
    );

    return {
      receiptNumber: ins[0].receipt_number,
      verifyCode: ins[0].verify_code,
      total: Number(ins[0].total_paid),
      crop: lot.crop_type,
      variety: lot.variety,
      units,
      unitLabel: label,
      unitSize: size,
      baseUnit: lot.sell_unit === 'batta' ? 'L' : 'kg',
    };
  }

  // Buyer tells us their payment reference (e.g. the mobile money transaction ID)
  async submitReference(authHeader: string | undefined, body: any) {
    const buyerId = this.buyerIdFromToken(authHeader);
    const group = String(body?.orderGroup || '').trim();
    const reference = String(body?.reference ?? '').trim().slice(0, 120);
    if (!group) throw new BadRequestException('Missing order');
    if (reference.length < 3) throw new BadRequestException('Enter the payment reference');
    const upd = rowsOf(
      await this.ds.query(
        `UPDATE buyer_purchases SET payment_reference = $1
         WHERE order_group = $2 AND buyer_account_id::text = $3 AND status = 'pending'
         RETURNING id`,
        [reference, group, buyerId],
      ),
    );
    if (!upd.length) throw new NotFoundException('Order not found, or it is no longer waiting for payment');
    return { ok: true };
  }

  // ---------- admin ----------

  async adminItems(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(`
      SELECT cs.id, cs.crop_type, cs.variety, cs.net_weight_kg, cs.purchase_price_per_kg, cs.total_purchase_cost,
             cs.status, cs.listed, cs.sell_unit, cs.unit_size, cs.list_price_per_unit, cs.min_order_units,
             cs.grade, cs.description, cs.created_at, r.moisture_level,
             (cs.product_image IS NOT NULL) AS has_own_photo, left(md5(cs.product_image), 8) AS photo_v,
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

    // Optional photo: a small picture sent as a data URL. removeImage clears it.
    const img = body?.productImage;
    if (typeof img === 'string' && img) {
      if (!/^data:image\/(jpeg|png|webp);base64,/i.test(img) || img.length > 1500000) {
        throw new BadRequestException('Use a JPG, PNG or WebP photo under about 1 MB');
      }
      await this.ds.query(`UPDATE company_stock SET product_image = $1 WHERE id::text = $2`, [img, id]);
    } else if (body?.removeImage) {
      await this.ds.query(`UPDATE company_stock SET product_image = NULL WHERE id::text = $1`, [id]);
    }
    return { ok: true };
  }

  async adminOrders(adminId?: string) {
    await this.requireAdmin(adminId);
    await this.releaseExpired();
    return this.ds.query(`
      SELECT bp.id, bp.order_group, bp.receipt_number, bp.crop_type, bp.variety, bp.quantity_kg, bp.price_per_kg,
             bp.subtotal, bp.commission_amount, bp.total_paid, bp.status, bp.created_at, bp.paid_at, bp.stock_id,
             bp.units, bp.unit_label, bp.unit_size,
             bp.payment_method, bp.pay_currency, bp.pay_amount, bp.fx_rate, bp.payment_reference,
             pm.label AS payment_method_label,
             ba.company_name, ba.contact_person, ba.phone, ba.email
      FROM buyer_purchases bp
      LEFT JOIN buyer_accounts ba ON bp.buyer_account_id::text = ba.id::text
      LEFT JOIN payment_methods pm ON pm.code = bp.payment_method
      ORDER BY bp.created_at DESC LIMIT 300
    `);
  }

  // Every waiting line of the same cart is handled together
  private async groupIds(id: string): Promise<string[]> {
    const rows = await this.ds.query(`SELECT id, order_group FROM buyer_purchases WHERE id::text = $1`, [id]);
    if (!rows.length) throw new NotFoundException('Order not found or already handled');
    const g = rows[0].order_group;
    if (!g) return [String(rows[0].id)];
    const all = await this.ds.query(`SELECT id FROM buyer_purchases WHERE order_group = $1 AND status = 'pending'`, [g]);
    const ids = all.map((r: any) => String(r.id));
    if (!ids.length) throw new NotFoundException('Order not found or already handled');
    return ids;
  }

  private async confirmOne(m: any, id: string) {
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
      await m.query(`UPDATE company_stock SET buyer_id = $1 WHERE id::text = $2`, [o.buyer_account_id, String(o.stock_id)]);
    } catch {
      await m.query('ROLLBACK TO SAVEPOINT link_buyer');
    }
  }

  async adminConfirmOrder(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    const ids = await this.groupIds(id);
    return this.ds.transaction(async (m: any) => {
      for (const oid of ids) {
        await this.confirmOne(m, oid);
      }
      return { ok: true, confirmed: ids.length };
    });
  }

  async adminCancelOrder(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    const ids = await this.groupIds(id);
    let done = 0;
    for (const oid of ids) {
      if (await this.cancelCore(oid, 'cancelled')) done += 1;
    }
    if (!done) throw new NotFoundException('Order not found or already handled');
    return { ok: true, cancelled: done };
  }

  // ---------- admin: how buyers can pay, and how they reach us ----------

  async adminPaymentMethods(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(
      `SELECT code, label, kind, currencies, enabled, instructions, account_name, account_number, provider, sort_order
       FROM payment_methods ORDER BY sort_order, label`,
    );
  }

  async adminUpdatePaymentMethod(adminId: string | undefined, code: string, body: any) {
    await this.requireAdmin(adminId);
    const label = String(body?.label ?? '').trim().slice(0, 80);
    if (!label) throw new BadRequestException('Give the method a name');
    const currencies = this.splitCurrencies(Array.isArray(body?.currencies) ? body.currencies.join(',') : body?.currencies);
    if (!currencies.length || currencies.some((c) => !CURRENCY_CODES.includes(c))) {
      throw new BadRequestException('Choose at least one valid currency');
    }
    const enabled = !!body?.enabled;
    const instructions = String(body?.instructions ?? '').trim().slice(0, 600);
    const accountName = String(body?.accountName ?? '').trim().slice(0, 100);
    const accountNumber = String(body?.accountNumber ?? '').trim().slice(0, 60);
    if (enabled && code !== 'cash' && !accountNumber && !instructions) {
      throw new BadRequestException('Add the account or number buyers should pay to, or instructions, before switching it on');
    }
    const upd = rowsOf(
      await this.ds.query(
        `UPDATE payment_methods
         SET label = $1, currencies = $2, enabled = $3, instructions = $4, account_name = $5, account_number = $6
         WHERE code = $7 RETURNING code`,
        [label, currencies.join(','), enabled, instructions, accountName, accountNumber, code],
      ),
    );
    if (!upd.length) throw new NotFoundException('Payment method not found');
    return { ok: true };
  }

  async adminContact(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.contactInfo();
  }

  async adminSaveContact(adminId: string | undefined, body: any) {
    await this.requireAdmin(adminId);
    const clean = (v: any, max: number) => String(v ?? '').trim().slice(0, max);
    const whatsapp = clean(body?.whatsapp, 30).replace(/[^\d+]/g, '');
    const phone = clean(body?.phone, 30);
    const email = clean(body?.email, 100);
    const pairs: [string, string][] = [
      ['contact_whatsapp', whatsapp],
      ['contact_phone', phone],
      ['contact_email', email],
    ];
    for (const [k, v] of pairs) {
      await this.ds.query(
        `INSERT INTO market_settings (key, value) VALUES ($1, $2)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [k, v],
      );
    }
    return { ok: true };
  }
}
