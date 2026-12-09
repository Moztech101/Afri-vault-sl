import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { DataSource } from 'typeorm';

const TOKEN_DAYS = 14;
const BUYER_STATUSES = ['active', 'pending', 'suspended'];

@Injectable()
export class ReviewService {
  constructor(private readonly ds: DataSource) {}

  // ---------- who is asking ----------

  private async requireAdmin(adminId?: string) {
    if (!adminId) throw new ForbiddenException('Admin sign-in required');
    const rows = await this.ds.query(`SELECT id FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    if (!rows.length) throw new ForbiddenException('Admin sign-in required');
  }

  private async requireAgent(agentId?: string) {
    if (!agentId) throw new ForbiddenException('Agent sign-in required');
    const rows = await this.ds.query(
      `SELECT id FROM agents WHERE id::text = $1 AND status = 'active' LIMIT 1`,
      [String(agentId)],
    );
    if (!rows.length) throw new ForbiddenException('Agent account is not active');
  }

  // ---------- signed session tokens (farmers and buyers) ----------

  private secret() {
    // Best: set AUTH_SECRET in Render. The fallback keeps things working until you do.
    const base = process.env.AUTH_SECRET || process.env.JWT_SECRET || process.env.DATABASE_URL || 'agrivault-sl';
    return createHash('sha256').update(String(base)).digest('hex');
  }

  private sign(kind: 'farmer' | 'buyer', id: string) {
    const exp = Date.now() + TOKEN_DAYS * 24 * 60 * 60 * 1000;
    const payload = `${kind}:${id}.${exp}`;
    const sig = createHmac('sha256', this.secret()).update(payload).digest('hex');
    return `${payload}.${sig}`;
  }

  private idFromToken(kind: 'farmer' | 'buyer', header?: string): string {
    const bad = () => new UnauthorizedException('Please sign in again');
    const token = String(header || '').replace(/^Bearer\s+/i, '').trim();
    const parts = token.split('.');
    if (parts.length !== 3) throw bad();
    const [who, exp, sig] = parts;
    const expected = createHmac('sha256', this.secret()).update(`${who}.${exp}`).digest('hex');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b) || Number(exp) < Date.now()) throw bad();
    const [k, id] = who.split(':');
    if (k !== kind || !id) throw bad();
    return id;
  }

  // Lock out guessing: 5 wrong tries = 15 minutes
  private failures = new Map<string, { n: number; until: number }>();

  private checkLock(key: string) {
    const rec = this.failures.get(key);
    if (rec && rec.until > Date.now()) {
      throw new UnauthorizedException('Too many wrong attempts. Try again in 15 minutes.');
    }
  }

  private noteFailure(key: string) {
    const n = (this.failures.get(key)?.n || 0) + 1;
    this.failures.set(key, n >= 5 ? { n: 0, until: Date.now() + 15 * 60 * 1000 } : { n, until: 0 });
  }

  // ---------- farmer session and receipts ----------

  async farmerSession(phone: string, pin: string) {
    const last8 = String(phone || '').replace(/\D/g, '').slice(-8);
    const pinStr = String(pin || '').trim();
    if (last8.length < 8 || !pinStr) throw new UnauthorizedException('Invalid phone or PIN');

    const key = 'farmer:' + last8;
    this.checkLock(key);

    const rows = await this.ds.query(
      `SELECT id, full_name, phone, pin FROM farmers
       WHERE right(regexp_replace(COALESCE(phone, ''), '\\D', '', 'g'), 8) = $1
         AND (status IS NULL OR status = 'active')
       LIMIT 5`,
      [last8],
    );
    const farmer = rows.find((r: any) => r.pin && String(r.pin) === pinStr);
    if (!farmer) {
      this.noteFailure(key);
      throw new UnauthorizedException('Invalid phone or PIN');
    }
    this.failures.delete(key);
    return {
      token: this.sign('farmer', String(farmer.id)),
      farmer: { id: farmer.id, fullName: farmer.full_name, phone: farmer.phone },
    };
  }

  async farmerReceipts(authHeader?: string) {
    const farmerId = this.idFromToken('farmer', authHeader);
    return this.ds.query(
      `SELECT r.id, r.receipt_number, r.crop_type, r.variety, r.net_weight_kg, r.price_per_kg, r.total_value,
              r.quality_grade, r.moisture_level, r.notes, r.created_at, r.verify_code,
              r.units, r.unit_label, r.unit_size, r.price_per_unit,
              CASE WHEN jsonb_typeof(r.crop_images) = 'array' THEN jsonb_array_length(r.crop_images) ELSE 0 END AS photo_count,
              w.warehouse_name,
              CASE
                WHEN NOT EXISTS (SELECT 1 FROM company_stock cs WHERE cs.receipt_id::text = r.id::text AND cs.status <> 'cancelled') THEN 'in_warehouse'
                WHEN EXISTS (SELECT 1 FROM company_stock cs WHERE cs.receipt_id::text = r.id::text AND cs.status = 'in_stock' AND cs.listed = true) THEN 'listed'
                WHEN EXISTS (SELECT 1 FROM company_stock cs WHERE cs.receipt_id::text = r.id::text AND cs.status = 'in_stock') THEN 'bought'
                ELSE 'sold'
              END AS stage
       FROM intake_receipts r
       LEFT JOIN warehouses w ON w.id::text = r.warehouse_id::text
       WHERE r.farmer_id::text = $1
       ORDER BY r.created_at DESC
       LIMIT 200`,
      [farmerId],
    );
  }

  async farmerReceiptPhotos(authHeader: string | undefined, id: string) {
    const farmerId = this.idFromToken('farmer', authHeader);
    const rows = await this.ds.query(
      `SELECT crop_images FROM intake_receipts WHERE id::text = $1 AND farmer_id::text = $2 LIMIT 1`,
      [String(id), farmerId],
    );
    if (!rows.length) throw new NotFoundException('Receipt not found');
    const imgs = rows[0].crop_images;
    return { images: Array.isArray(imgs) ? imgs : [] };
  }

  // ---------- buyer session and purchases ----------

  async buyerSession(identifier: string, password: string) {
    const ident = String(identifier || '').trim();
    const pw = String(password || '');
    if (!ident || !pw) throw new UnauthorizedException('Invalid email/phone or password');

    const key = 'buyer:' + ident.toLowerCase();
    this.checkLock(key);

    let rows: any[];
    if (ident.includes('@')) {
      rows = await this.ds.query(
        `SELECT id, company_name, contact_person, password, status FROM buyer_accounts
         WHERE lower(email) = lower($1) LIMIT 5`,
        [ident],
      );
    } else {
      const last8 = ident.replace(/\D/g, '').slice(-8);
      if (last8.length < 8) throw new UnauthorizedException('Invalid email/phone or password');
      rows = await this.ds.query(
        `SELECT id, company_name, contact_person, password, status FROM buyer_accounts
         WHERE right(regexp_replace(COALESCE(phone, ''), '\\D', '', 'g'), 8) = $1 LIMIT 5`,
        [last8],
      );
    }

    const buyer = rows.find((r) => r.password && String(r.password) === pw);
    if (!buyer) {
      this.noteFailure(key);
      throw new UnauthorizedException('Invalid email/phone or password');
    }
    if (String(buyer.status || '').toLowerCase() === 'suspended') {
      throw new ForbiddenException('This account is suspended. Please contact AgriVault.');
    }
    this.failures.delete(key);
    return {
      token: this.sign('buyer', String(buyer.id)),
      buyer: { id: buyer.id, companyName: buyer.company_name, contactPerson: buyer.contact_person },
    };
  }

  async buyerPurchases(authHeader?: string) {
    const buyerId = this.idFromToken('buyer', authHeader);
    return this.ds.query(
      `SELECT id, receipt_number, crop_type, variety, quantity_kg, price_per_kg, subtotal,
              commission_percent, commission_amount, total_paid, status, created_at, paid_at, verify_code
       FROM buyer_purchases
       WHERE buyer_account_id::text = $1
       ORDER BY created_at DESC
       LIMIT 200`,
      [buyerId],
    );
  }

  // ---------- public: scan a QR code ----------

  private maskPhone(p: any) {
    const d = String(p || '').replace(/\D/g, '');
    return d.length >= 4 ? `••••••${d.slice(-3)}` : null;
  }

  async publicVerify(rawCode: string) {
    const code = String(rawCode || '').replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 32);
    if (code.length < 8) throw new NotFoundException('Receipt not found');

    const rows = await this.ds.query(
      `SELECT r.receipt_number, r.crop_type, r.variety, r.net_weight_kg, r.price_per_kg, r.total_value,
              r.quality_grade, r.moisture_level, r.created_at, r.verify_code,
              r.units, r.unit_label, r.unit_size, r.price_per_unit,
              f.full_name AS farmer_name, f.phone AS farmer_phone,
              w.warehouse_name
       FROM intake_receipts r
       LEFT JOIN farmers f ON f.id::text = r.farmer_id::text
       LEFT JOIN warehouses w ON w.id::text = r.warehouse_id::text
       WHERE r.verify_code = $1
       LIMIT 1`,
      [code],
    );
    if (rows.length) {
      const r = rows[0];
      return { type: 'intake', ...r, farmer_phone: this.maskPhone(r.farmer_phone) };
    }

    // A buyer purchase. The platform's commission is deliberately not shown.
    const p = await this.ds.query(
      `SELECT p.receipt_number, p.crop_type, p.variety, p.quantity_kg, p.price_per_kg, p.subtotal, p.total_paid,
              p.status, p.created_at, p.paid_at, p.verify_code,
              b.company_name, b.contact_person
       FROM buyer_purchases p
       LEFT JOIN buyer_accounts b ON b.id::text = p.buyer_account_id::text
       WHERE p.verify_code = $1
       LIMIT 1`,
      [code],
    );
    if (p.length) return { type: 'purchase', ...p[0] };

    throw new NotFoundException('Receipt not found');
  }

  // ---------- admin: farmers ----------

  async adminFarmers(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(
      `SELECT f.id, f.full_name, f.phone, f.location, f.farm_size, f.id_number, f.status, f.created_at,
              (f.photo_url IS NOT NULL AND f.photo_url <> '') AS has_photo,
              (f.id_photo_url IS NOT NULL AND f.id_photo_url <> '') AS has_id_photo,
              a.full_name AS agent_name
       FROM farmers f
       LEFT JOIN agents a ON a.id::text = f.registered_by::text
       ORDER BY f.created_at DESC
       LIMIT 1000`,
    );
  }

  async adminFarmerProfile(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    const rows = await this.ds.query(
      `SELECT f.id, f.full_name, f.phone, f.location, f.farm_size, f.id_number, f.status, f.created_at,
              f.photo_url, f.id_photo_url,
              a.full_name AS agent_name, a.phone AS agent_phone, a.district AS agent_district
       FROM farmers f
       LEFT JOIN agents a ON a.id::text = f.registered_by::text
       WHERE f.id::text = $1
       LIMIT 1`,
      [String(id)],
    );
    if (!rows.length) throw new NotFoundException('Farmer not found');

    const receipts = await this.ds.query(
      `SELECT id, receipt_number, crop_type, net_weight_kg, total_value, created_at
       FROM intake_receipts
       WHERE farmer_id::text = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [String(id)],
    );
    return { ...rows[0], receipts };
  }

  // ---------- admin: receipts ----------

  async adminReceipts(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(
      `SELECT r.id, r.receipt_number, r.crop_type, r.variety, r.net_weight_kg, r.price_per_kg, r.total_value,
              r.quality_grade, r.moisture_level, r.notes, r.created_at, r.verify_code,
              r.units, r.unit_label, r.unit_size, r.price_per_unit,
              CASE WHEN jsonb_typeof(r.crop_images) = 'array' THEN jsonb_array_length(r.crop_images) ELSE 0 END AS photo_count,
              f.full_name AS farmer_name, f.phone AS farmer_phone,
              w.warehouse_name,
              a.full_name AS agent_name
       FROM intake_receipts r
       LEFT JOIN farmers f ON f.id::text = r.farmer_id::text
       LEFT JOIN warehouses w ON w.id::text = r.warehouse_id::text
       LEFT JOIN agents a ON a.id::text = r.created_by::text
       ORDER BY r.created_at DESC
       LIMIT 1000`,
    );
  }

  async adminReceiptPhotos(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    const rows = await this.ds.query(
      `SELECT id, receipt_number, crop_images FROM intake_receipts WHERE id::text = $1 LIMIT 1`,
      [String(id)],
    );
    if (!rows.length) throw new NotFoundException('Receipt not found');
    const imgs = rows[0].crop_images;
    return { id: rows[0].id, receipt_number: rows[0].receipt_number, images: Array.isArray(imgs) ? imgs : [] };
  }

  // ---------- admin: buyer accounts ----------

  // Never returns the password
  async adminBuyerAccounts(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(
      `SELECT b.id, b.company_name, b.contact_person, b.phone, b.email, b.buyer_type, b.location, b.status, b.created_at,
              (SELECT COUNT(*)::int FROM buyer_purchases p WHERE p.buyer_account_id::text = b.id::text) AS purchase_count,
              (SELECT COALESCE(SUM(p.total_paid), 0) FROM buyer_purchases p WHERE p.buyer_account_id::text = b.id::text) AS total_spent
       FROM buyer_accounts b
       ORDER BY b.created_at DESC
       LIMIT 1000`,
    );
  }

  async adminBuyerPurchases(adminId: string | undefined, buyerId: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(
      `SELECT id, receipt_number, crop_type, variety, quantity_kg, price_per_kg, total_paid, status, created_at, paid_at, verify_code
       FROM buyer_purchases
       WHERE buyer_account_id::text = $1
       ORDER BY created_at DESC
       LIMIT 200`,
      [String(buyerId)],
    );
  }

  async adminSetBuyerStatus(adminId: string | undefined, buyerId: string, status: string) {
    await this.requireAdmin(adminId);
    const next = String(status || '').toLowerCase();
    if (!BUYER_STATUSES.includes(next)) throw new NotFoundException('Unknown status');
    const rows = await this.ds.query(
      `UPDATE buyer_accounts SET status = $1 WHERE id::text = $2 RETURNING id, status`,
      [next, String(buyerId)],
    );
    if (!rows.length) throw new NotFoundException('Buyer not found');
    return rows[0];
  }

  // ---------- agent: their own archive ----------

  async agentFarmers(agentId?: string) {
    await this.requireAgent(agentId);
    return this.ds.query(
      `SELECT f.id, f.full_name, f.phone, f.location, f.farm_size, f.id_number, f.status, f.created_at,
              (f.photo_url IS NOT NULL AND f.photo_url <> '') AS has_photo,
              (f.id_photo_url IS NOT NULL AND f.id_photo_url <> '') AS has_id_photo,
              (SELECT COUNT(*)::int FROM intake_receipts r WHERE r.farmer_id::text = f.id::text) AS receipt_count
       FROM farmers f
       WHERE f.registered_by::text = $1
       ORDER BY f.created_at DESC
       LIMIT 500`,
      [String(agentId)],
    );
  }

  async agentReceipts(agentId?: string) {
    await this.requireAgent(agentId);
    return this.ds.query(
      `SELECT r.id, r.receipt_number, r.crop_type, r.net_weight_kg, r.price_per_kg, r.total_value,
              r.quality_grade, r.created_at, r.verify_code, f.full_name AS farmer_name
       FROM intake_receipts r
       LEFT JOIN farmers f ON f.id::text = r.farmer_id::text
       WHERE r.created_by::text = $1
       ORDER BY r.created_at DESC
       LIMIT 500`,
      [String(agentId)],
    );
  }
}
