import { Controller, Get, Param, Headers, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { DataSource } from 'typeorm';

// Receipts for marketplace orders: the buyer's own list, and the public "scan the QR" check.
@Controller('marketplace')
export class ReceiptsController {
  constructor(private readonly ds: DataSource) {}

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

  // Signed-in buyer: all of their orders with receipt codes
  @Get('my-receipts')
  async myReceipts(@Headers('authorization') auth: string) {
    const buyerId = this.buyerIdFromToken(auth);
    try {
      await this.ds.query(
        `UPDATE buyer_purchases
         SET verify_code = upper(substr(md5(random()::text || id::text), 1, 10))
         WHERE buyer_account_id::text = $1 AND verify_code IS NULL`,
        [buyerId],
      );
    } catch {
      // never block the list because of this
    }
    return this.ds.query(
      `SELECT id, receipt_number, verify_code, crop_type, variety, quantity_kg, price_per_kg,
              subtotal, commission_percent, commission_amount, total_paid, status,
              created_at, paid_at, units, unit_label, unit_size, price_per_unit
       FROM buyer_purchases
       WHERE buyer_account_id::text = $1
       ORDER BY created_at DESC
       LIMIT 200`,
      [buyerId],
    );
  }

  // Public: anyone who scans the QR code. Never shows the farmer's name or what the company paid.
  @Get('receipt/:code')
  async publicReceipt(@Param('code') code: string) {
    const c = String(code || '').trim();
    if (!c) throw new NotFoundException('No such receipt');

    const rows = await this.ds.query(
      `SELECT bp.id, bp.receipt_number, bp.verify_code, bp.crop_type, bp.variety, bp.quantity_kg, bp.price_per_kg,
              bp.subtotal, bp.commission_percent, bp.commission_amount, bp.total_paid, bp.status,
              bp.created_at, bp.paid_at, bp.units, bp.unit_label, bp.unit_size, bp.price_per_unit,
              ba.company_name, ba.contact_person,
              cs.receipt_id, cs.grade AS stock_grade,
              w.warehouse_name, w.location AS warehouse_location
       FROM buyer_purchases bp
       LEFT JOIN buyer_accounts ba ON ba.id::text = bp.buyer_account_id::text
       LEFT JOIN company_stock cs ON cs.id::text = bp.stock_id::text
       LEFT JOIN warehouses w ON w.id::text = cs.warehouse_id::text
       WHERE upper(bp.verify_code) = upper($1)
       LIMIT 1`,
      [c],
    );
    if (!rows.length) throw new NotFoundException('No such receipt');
    const row = rows[0];

    // Where the produce came from (best effort: missing pieces are simply left out)
    const origin: any = { grade: row.stock_grade || null, moisture: null, intakeDate: null, district: null };
    if (row.receipt_id) {
      try {
        const r = await this.ds.query(
          `SELECT quality_grade, moisture_level, created_at FROM intake_receipts WHERE id::text = $1`,
          [String(row.receipt_id)],
        );
        if (r.length) {
          origin.grade = origin.grade || r[0].quality_grade || null;
          origin.moisture = r[0].moisture_level || null;
          origin.intakeDate = r[0].created_at || null;
        }
      } catch {
        // ignore
      }
      try {
        const d = await this.ds.query(
          `SELECT f.district FROM intake_receipts r
           JOIN farmers f ON f.id::text = r.farmer_id::text
           WHERE r.id::text = $1`,
          [String(row.receipt_id)],
        );
        if (d.length && d[0].district) origin.district = d[0].district;
      } catch {
        // the farmers table may not have a district column, that is fine
      }
    }
    delete row.receipt_id;
    delete row.stock_grade;
    return { ...row, origin };
  }
}
