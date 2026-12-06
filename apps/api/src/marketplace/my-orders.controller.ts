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

    return this.ds.query(
      `SELECT id, receipt_number, verify_code, crop_type, variety, quantity_kg, price_per_kg,
              subtotal, commission_percent, commission_amount, total_paid, status,
              created_at, paid_at, units, unit_label, unit_size, price_per_unit
       FROM buyer_purchases
       WHERE buyer_account_id::text = $1
       ORDER BY created_at DESC
       LIMIT 200`,
      [id],
    );
  }
}
