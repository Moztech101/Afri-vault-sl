import { Controller, Get, Post, Param, Body, Headers, ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

const r2 = (x: number) => Math.round(x * 100) / 100;
const num = (v: any) => Number(v) || 0;

// TypeORM can return [rows, count] for DELETE ... RETURNING. Always get plain rows.
const rowsOf = (r: any): any[] =>
  Array.isArray(r) && r.length === 2 && Array.isArray(r[0]) && typeof r[1] === 'number' ? r[0] : r;

// Admin-only tools: see every record, fix stock, and remove test data.
@Controller('admin-tools')
export class AdminToolsController {
  constructor(private readonly ds: DataSource) {}

  private async requireAdmin(adminId?: string) {
    if (!adminId) throw new ForbiddenException('Admin sign-in required');
    const rows = await this.ds.query(`SELECT id FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    if (!rows.length) throw new ForbiddenException('Admin sign-in required');
  }

  // Run a query, and if it fails return an empty list instead of breaking the whole page
  private async safe(sql: string, fallbackSql?: string): Promise<any[]> {
    try {
      return await this.ds.query(sql);
    } catch {
      if (!fallbackSql) return [];
      try {
        return await this.ds.query(fallbackSql);
      } catch {
        return [];
      }
    }
  }

  @Get('overview')
  async overview(@Headers('x-admin-id') adminId: string) {
    await this.requireAdmin(adminId);

    const stock = await this.safe(`
      SELECT cs.id, cs.crop_type, cs.variety, cs.net_weight_kg, cs.purchase_price_per_kg, cs.total_purchase_cost,
             cs.selling_price_per_kg, cs.status, cs.listed, cs.receipt_id, cs.parent_stock_id, cs.created_at,
             w.warehouse_name,
             (r.id IS NOT NULL) AS receipt_found,
             (SELECT COUNT(*)::int FROM buyer_purchases bp WHERE bp.stock_id::text = cs.id::text) AS order_count
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id::text = w.id::text
      LEFT JOIN intake_receipts r ON cs.receipt_id::text = r.id::text
      ORDER BY cs.created_at DESC LIMIT 500`);

    const orders = await this.safe(`
      SELECT bp.id, bp.receipt_number, bp.crop_type, bp.variety, bp.quantity_kg, bp.total_paid, bp.status,
             bp.created_at, bp.units, bp.unit_label, ba.company_name
      FROM buyer_purchases bp
      LEFT JOIN buyer_accounts ba ON bp.buyer_account_id::text = ba.id::text
      ORDER BY bp.created_at DESC LIMIT 500`);

    const payments = await this.safe(`
      SELECT p.id, p.amount, p.status, p.payment_method, p.notes, p.created_at, p.receipt_id, f.full_name AS farmer_name
      FROM payments p
      LEFT JOIN farmers f ON p.farmer_id::text = f.id::text
      ORDER BY p.created_at DESC LIMIT 500`);

    const leads = await this.safe(`
      SELECT id, name, phone, crop_type, quantity_kg, message, source, created_at
      FROM buyer_leads ORDER BY created_at DESC LIMIT 500`);

    const receipts = await this.safe(
      `SELECT r.id, r.receipt_number, r.crop_type, r.variety, r.net_weight_kg, r.price_per_kg, r.total_value, r.created_at,
              f.full_name AS farmer_name, w.warehouse_name,
              (SELECT COUNT(*)::int FROM company_stock cs WHERE cs.receipt_id::text = r.id::text) AS stock_count,
              (SELECT COUNT(*)::int FROM payments p WHERE p.receipt_id::text = r.id::text) AS payment_count
       FROM intake_receipts r
       LEFT JOIN farmers f ON r.farmer_id::text = f.id::text
       LEFT JOIN warehouses w ON r.warehouse_id::text = w.id::text
       ORDER BY r.created_at DESC LIMIT 500`,
      `SELECT r.id, r.crop_type, r.created_at FROM intake_receipts r ORDER BY r.created_at DESC LIMIT 500`,
    );

    // Mark the ones that look wrong
    stock.forEach((s: any) => {
      const flags: string[] = [];
      if (!s.crop_type) flags.push('No crop name');
      if (!s.receipt_found) flags.push('No intake receipt behind it');
      if (num(s.net_weight_kg) <= 0) flags.push('Zero weight');
      s.flags = flags;
    });
    payments.forEach((p: any) => {
      const flags: string[] = [];
      if (!num(p.amount)) flags.push('No amount');
      if (!p.farmer_name) flags.push('No farmer');
      p.flags = flags;
    });
    receipts.forEach((r: any) => {
      const flags: string[] = [];
      if (!r.crop_type) flags.push('No crop name');
      if (r.net_weight_kg !== undefined && num(r.net_weight_kg) <= 0) flags.push('Zero weight');
      if (!r.farmer_name) flags.push('No farmer');
      r.flags = flags;
    });
    orders.forEach((o: any) => {
      o.flags = [];
    });
    leads.forEach((l: any) => {
      l.flags = [];
    });

    return { stock, orders, payments, leads, receipts };
  }

  // Fix a stock item that is in the warehouse
  @Post('stock/:id')
  async editStock(@Headers('x-admin-id') adminId: string, @Param('id') id: string, @Body() body: any) {
    await this.requireAdmin(adminId);
    const crop = String(body?.cropType ?? '').trim().slice(0, 60);
    const variety = String(body?.variety ?? '').trim().slice(0, 60);
    const weight = Number(body?.netWeightKg);
    if (!isFinite(weight) || weight <= 0) throw new BadRequestException('Enter a weight above 0');
    const rawCost = body?.costPerKg;
    const cost = rawCost === '' || rawCost === null || rawCost === undefined ? null : Number(rawCost);
    if (cost !== null && (!isFinite(cost) || cost < 0)) throw new BadRequestException('Enter a valid cost');

    const found = await this.ds.query(`SELECT status FROM company_stock WHERE id::text = $1`, [id]);
    if (!found.length) throw new NotFoundException('Stock item not found');
    if (found[0].status !== 'in_stock') throw new BadRequestException('Only items that are in stock can be edited');

    await this.ds.query(
      `UPDATE company_stock
       SET crop_type = NULLIF($1, ''),
           variety = NULLIF($2, ''),
           net_weight_kg = $3::numeric,
           purchase_price_per_kg = COALESCE($4::numeric, purchase_price_per_kg),
           total_purchase_cost = COALESCE($5::numeric, purchase_price_per_kg * $3::numeric, total_purchase_cost),
           listed = CASE WHEN listed AND unit_size > 0 AND $3::numeric < unit_size THEN false ELSE listed END
       WHERE id::text = $6 AND status = 'in_stock'`,
      [crop, variety, weight, cost, cost !== null ? r2(cost * weight) : null, id],
    );
    return { ok: true };
  }

  // Delete test records. Each one is checked first so real records that are still in use are kept.
  @Post('delete')
  async remove(@Headers('x-admin-id') adminId: string, @Body() body: any) {
    await this.requireAdmin(adminId);
    const kind = String(body?.kind || '');
    const tables: any = {
      stock: 'company_stock',
      orders: 'buyer_purchases',
      payments: 'payments',
      leads: 'buyer_leads',
      receipts: 'intake_receipts',
    };
    const table = tables[kind];
    if (!table) throw new BadRequestException('Unknown kind of record');
    const ids: string[] = Array.isArray(body?.ids) ? body.ids.map((x: any) => String(x)).slice(0, 200) : [];
    if (!ids.length) throw new BadRequestException('Nothing selected');

    let deleted = 0;
    const skipped: { id: string; reason: string }[] = [];

    for (const id of ids) {
      try {
        if (kind === 'stock') {
          const used = await this.ds.query(`SELECT 1 FROM buyer_purchases WHERE stock_id::text = $1 LIMIT 1`, [id]);
          if (used.length) {
            skipped.push({ id, reason: 'It has an order. Delete the order first.' });
            continue;
          }
        }
        if (kind === 'orders') {
          const o = await this.ds.query(`SELECT status FROM buyer_purchases WHERE id::text = $1`, [id]);
          if (o.length && o[0].status === 'pending') {
            skipped.push({ id, reason: 'This order is still waiting. Cancel it in Marketplace first.' });
            continue;
          }
        }
        if (kind === 'receipts') {
          const inStock = await this.ds.query(`SELECT 1 FROM company_stock WHERE receipt_id::text = $1 LIMIT 1`, [id]);
          const inPay = await this.ds.query(`SELECT 1 FROM payments WHERE receipt_id::text = $1 LIMIT 1`, [id]);
          if (inStock.length || inPay.length) {
            skipped.push({ id, reason: 'Stock or payments are linked to this receipt. Delete those first.' });
            continue;
          }
          try {
            const fees = await this.ds.query(`SELECT 1 FROM storage_fees WHERE receipt_id::text = $1 LIMIT 1`, [id]);
            if (fees.length) {
              skipped.push({ id, reason: 'A storage fee is linked to this receipt.' });
              continue;
            }
          } catch {
            // storage_fees may link differently, ignore
          }
        }
        const gone = rowsOf(await this.ds.query(`DELETE FROM ${table} WHERE id::text = $1 RETURNING id`, [id]));
        if (gone.length > 0) deleted += 1;
      } catch {
        skipped.push({ id, reason: 'Other records still depend on it.' });
      }
    }
    return { ok: true, deleted, skipped };
  }
}
