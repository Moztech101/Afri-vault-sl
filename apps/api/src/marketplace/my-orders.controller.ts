import { Controller, Get, Param } from '@nestjs/common';
import { DataSource } from 'typeorm';

// The buyer dashboard reads the buyer's own orders from here.
@Controller('marketplace')
export class MyOrdersController {
  constructor(private readonly ds: DataSource) {}

  @Get('my-orders/:buyerId')
  async myOrders(@Param('buyerId') buyerId: string) {
    const id = String(buyerId || '').trim();
    if (!id) return [];

    // Give every order a receipt code so its QR / printable receipt works
    try {
      await this.ds.query(
        `UPDATE buyer_purchases
         SET verify_code = upper(substr(md5(random()::text || id::text), 1, 10))
         WHERE buyer_account_id::text = $1 AND verify_code IS NULL`,
        [id],
      );
    } catch {
      // never block the list because of this
    }

    const columns = `bp.id, bp.receipt_number, bp.verify_code, bp.crop_type, bp.variety, bp.quantity_kg, bp.price_per_kg,
              bp.subtotal, bp.commission_percent, bp.commission_amount, bp.total_paid, bp.status,
              bp.created_at, bp.paid_at, bp.units, bp.unit_label, bp.unit_size, bp.price_per_unit`;
    try {
      return await this.ds.query(
        `SELECT ${columns},
                bp.order_group, bp.payment_method, bp.pay_currency, bp.pay_amount, bp.payment_reference,
                pm.label AS payment_method_label, pm.instructions AS payment_instructions,
                pm.account_name AS payment_account_name, pm.account_number AS payment_account_number
         FROM buyer_purchases bp
         LEFT JOIN payment_methods pm ON pm.code = bp.payment_method
         WHERE bp.buyer_account_id::text = $1
         ORDER BY bp.created_at DESC
         LIMIT 200`,
        [id],
      );
    } catch (e1) {
      console.error('my-orders (full query) failed', e1);
    }
    try {
      // payment columns not added yet: still show the orders
      return await this.ds.query(
        `SELECT ${columns} FROM buyer_purchases bp
         WHERE bp.buyer_account_id::text = $1 ORDER BY bp.created_at DESC LIMIT 200`,
        [id],
      );
    } catch (e2) {
      console.error('my-orders (second query) failed', e2);
    }
    // Last resort: only the columns every order has
    return this.ds.query(
      `SELECT bp.id, bp.receipt_number, bp.crop_type, bp.variety, bp.quantity_kg, bp.price_per_kg,
              bp.subtotal, bp.commission_amount, bp.total_paid, bp.status, bp.created_at
       FROM buyer_purchases bp
       WHERE bp.buyer_account_id::text = $1 ORDER BY bp.created_at DESC LIMIT 200`,
      [id],
    );
  }
}
