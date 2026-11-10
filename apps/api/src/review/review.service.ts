import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { DataSource } from 'typeorm';

const TOKEN_DAYS = 14;
// Columns we never show on the public verify page for buyer purchases
const HIDE = /(^id$|_id$|pin|password|token|secret|verify_code|phone|email|address|image|photo)/i;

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

  // ---------- farmer session (signed token) ----------

  private secret() {
    // Best: set AUTH_SECRET in Render. Fallback keeps things working until you do.
    const base = process.env.AUTH_SECRET || process.env.JWT_SECRET || process.env.DATABASE_URL || 'agrivault-sl';
    return createHash('sha256').update(String(base)).digest('hex');
  }

  private sign(farmerId: string) {
    const exp = Date.now() + TOKEN_DAYS * 24 * 60 * 60 * 1000;
    const payload = `${farmerId}.${exp}`;
    const sig = createHmac('sha256', this.secret()).update(payload).digest('hex');
    return `${payload}.${sig}`;
  }

  private farmerIdFromToken(header?: string): string {
    const token = String(header || '').replace(/^Bearer\s+/i, '').trim();
    const parts = token.split('.');
    if (parts.length !== 3) throw new UnauthorizedException('Please confirm your PIN again');
    const [id, exp, sig] = parts;
    const expected = createHmac('sha256', this.secret()).update(`${id}.${exp}`).digest('hex');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b) || Number(exp) < Date.now()) {
      throw new UnauthorizedException('Please confirm your PIN again');
    }
    return id;
  }

  private failures = new Map<string, { n: number; until: number }>();

  async farmerSession(phone: string, pin: string) {
    const last8 = String(phone || '').replace(/\D/g, '').slice(-8);
    const pinStr = String(pin || '').trim();
    if (last8.length < 8 || !pinStr) throw new UnauthorizedException('Invalid phone or PIN');

    const rec = this.failures.get(last8);
    if (rec && rec.until > Date.now()) {
      throw new UnauthorizedException('Too many wrong attempts. Try again in 15 minutes.');
    }

    const rows = await this.ds.query(
      `SELECT id, full_name, phone, pin FROM farmers
       WHERE right(regexp_replace(COALESCE(phone, ''), '\\D', '', 'g'), 8) = $1
         AND (status IS NULL OR status = 'active')
       LIMIT 5`,
      [last8],
    );
    const farmer = rows.find((r: any) => r.pin && String(r.pin) === pinStr);

    if (!farmer) {
      const n = (rec?.n || 0) + 1;
      this.failures.set(last8, n >= 5 ? { n: 0, until: Date.now() + 15 * 60 * 1000 } : { n, until: 0 });
      throw new UnauthorizedException('Invalid phone or PIN');
    }
    this.failures.delete(last8);
    return { token: this.sign(String(farmer.id)), farmer: { id: farmer.id, fullName: farmer.full_name, phone: farmer.phone } };
  }

  // ---------- farmer: their own receipts ----------

  async farmerReceipts(authHeader?: string) {
    const farmerId = this.farmerIdFromToken(authHeader);
    return this.ds.query(
      `SELECT r.id, r.receipt_number, r.crop_type, r.variety, r.net_weight_kg, r.price_per_kg, r.total_value,
              r.quality_grade, r.moisture_level, r.notes, r.created_at, r.verify_code,
              CASE WHEN jsonb_typeof(r.crop_images) = 'array' THEN jsonb_array_length(r.crop_images) ELSE 0 END AS photo_count,
              w.warehouse_name
       FROM intake_receipts r
       LEFT JOIN warehouses w ON w.id::text = r.warehouse_id::text
       WHERE r.farmer_id::text = $1
       ORDER BY r.created_at DESC
       LIMIT 200`,
      [farmerId],
    );
  }

  async farmerReceiptPhotos(authHeader: string | undefined, id: string) {
    const farmerId = this.farmerIdFromToken(authHeader);
    const rows = await this.ds.query(
      `SELECT crop_images FROM intake_receipts WHERE id::text = $1 AND farmer_id::text = $2 LIMIT 1`,
      [String(id), farmerId],
    );
    if (!rows.length) throw new NotFoundException('Receipt not found');
    const imgs = rows[0].crop_images;
    return { images: Array.isArray(imgs) ? imgs : [] };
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

    // A buyer purchase. We don't know every column, so show the safe ones.
    try {
      const p = await this.ds.query(`SELECT to_jsonb(bp) AS row FROM buyer_purchases bp WHERE bp.verify_code = $1 LIMIT 1`, [code]);
      if (p.length) {
        const row = p[0].row || {};
        const details = Object.entries(row)
          .filter(([k, v]) => !HIDE.test(k) && v !== null && v !== '' && typeof v !== 'object' && String(v).length <= 200)
          .map(([k, v]) => ({
            label: k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            value: v,
          }));
        return { type: 'purchase', verify_code: code, details };
      }
    } catch {
      // table or column missing: treat as not found
    }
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
