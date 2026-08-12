import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BuyerPurchase } from './entities/buyer-purchase.entity';

@Injectable()
export class BuyerPurchasesService {
  constructor(@InjectRepository(BuyerPurchase) private readonly repo: Repository<BuyerPurchase>) {}

  async findAll() {
    return this.repo.query(`
      SELECT bp.*, 
             ba.company_name as buyer_name,
             ba.phone as buyer_phone
      FROM buyer_purchases bp
      LEFT JOIN buyer_accounts ba ON bp.buyer_account_id = ba.id
      ORDER BY bp.created_at DESC
    `);
  }

  async findByBuyer(buyerAccountId: string) {
    return this.repo.query(
      `SELECT * FROM buyer_purchases WHERE buyer_account_id = $1 ORDER BY created_at DESC`,
      [buyerAccountId]
    );
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT 
        COALESCE(SUM(subtotal), 0) as total_sales,
        COALESCE(SUM(commission_amount), 0) as total_commission,
        COALESCE(SUM(total_paid), 0) as total_revenue,
        COUNT(*) as total_transactions,
        AVG(commission_percent) as avg_commission_rate
      FROM buyer_purchases
      WHERE status = 'completed'
    `);
    return result[0];
  }

  async getCommissionByCrop() {
    return this.repo.query(`
      SELECT crop_type, 
             COALESCE(SUM(commission_amount), 0) as total_commission,
             COUNT(*) as transactions,
             AVG(commission_percent) as avg_rate
      FROM buyer_purchases 
      WHERE status = 'completed'
      GROUP BY crop_type
      ORDER BY total_commission DESC
    `);
  }

  async createPurchase(dto: any) {
    const commissionPercent = Number(dto.commissionPercent || 5);
    const subtotal = Number(dto.quantityKg) * Number(dto.pricePerKg);
    const commissionAmount = subtotal * (commissionPercent / 100);
    const totalPaid = subtotal + commissionAmount;
    const receiptNumber = 'BUY-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

    const result = await this.repo.query(
      `INSERT INTO buyer_purchases 
       (buyer_account_id, stock_id, crop_type, variety, quantity_kg, price_per_kg, subtotal, commission_percent, commission_amount, total_paid, receipt_number, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'completed') 
       RETURNING *`,
      [dto.buyerAccountId, dto.stockId, dto.cropType, dto.variety, dto.quantityKg, dto.pricePerKg, subtotal, commissionPercent, commissionAmount, totalPaid, receiptNumber]
    );

    // FIX: Only mark stock as sold. Do NOT touch buyer_id — reserved for admin trading module
    if (dto.stockId) {
      await this.repo.query(
        `UPDATE company_stock SET status = 'sold', sale_date = NOW() WHERE id = $1`,
        [dto.stockId]
      );
    }

    return result[0];
  }
}
