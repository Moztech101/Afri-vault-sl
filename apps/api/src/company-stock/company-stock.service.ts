import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyStock } from './entities/company-stock.entity';

@Injectable()
export class CompanyStockService {
  constructor(@InjectRepository(CompanyStock) private readonly repo: Repository<CompanyStock>) {}

  async findAll() {
    return this.repo.query(`
      SELECT cs.*, 
             f.first_name || ' ' || f.last_name as farmer_name,
             b.company_name as buyer_name
      FROM company_stock cs
      LEFT JOIN farmers f ON cs.farmer_id = f.id
      LEFT JOIN buyers b ON cs.buyer_id = b.id
      ORDER BY cs.created_at DESC
    `);
  }

  async findInStock() {
    return this.repo.query(`SELECT * FROM company_stock WHERE status = 'in_stock' ORDER BY created_at DESC`);
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT 
        COALESCE(SUM(total_purchase_cost), 0) as total_invested,
        COALESCE(SUM(CASE WHEN status = 'sold' THEN total_selling_value ELSE 0 END), 0) as total_revenue,
        COALESCE(SUM(CASE WHEN status = 'sold' THEN profit_loss ELSE 0 END), 0) as total_profit,
        COALESCE(SUM(CASE WHEN status = 'in_stock' THEN total_purchase_cost ELSE 0 END), 0) as inventory_value,
        COUNT(*) as total_trades,
        COUNT(CASE WHEN status = 'sold' THEN 1 END) as sold_count,
        COUNT(CASE WHEN status = 'in_stock' THEN 1 END) as in_stock_count
      FROM company_stock
    `);
    return result[0];
  }

  async purchaseFromFarmer(dto: any) {
    const totalCost = Number(dto.netWeightKg) * Number(dto.purchasePricePerKg);
    const result = await this.repo.query(
      `INSERT INTO company_stock (receipt_id, farmer_id, crop_type, variety, net_weight_kg, purchase_price_per_kg, total_purchase_cost, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'in_stock') RETURNING *`,
      [dto.receiptId, dto.farmerId, dto.cropType, dto.variety, dto.netWeightKg, dto.purchasePricePerKg, totalCost]
    );
    return result[0];
  }

  async sellStock(id: string, dto: any) {
    const stock = await this.repo.query(`SELECT * FROM company_stock WHERE id = $1`, [id]);
    if (!stock[0]) throw new Error('Stock not found');

    const sellingValue = Number(stock[0].net_weight_kg) * Number(dto.sellingPricePerKg);
    const profit = sellingValue - Number(stock[0].total_purchase_cost);
    const marginPercent = (profit / Number(stock[0].total_purchase_cost)) * 100;

    await this.repo.query(
      `UPDATE company_stock 
       SET buyer_id = $1, selling_price_per_kg = $2, total_selling_value = $3, 
           status = 'sold', profit_loss = $4, profit_margin_percent = $5, sale_date = NOW()
       WHERE id = $6`,
      [dto.buyerId, dto.sellingPricePerKg, sellingValue, profit, marginPercent, id]
    );

    return { success: true, profit, marginPercent };
  }

  async getProfitByCrop() {
    return this.repo.query(`
      SELECT crop_type, 
             COALESCE(SUM(profit_loss), 0) as total_profit,
             COUNT(*) as trades,
             AVG(profit_margin_percent) as avg_margin
      FROM company_stock 
      WHERE status = 'sold'
      GROUP BY crop_type
      ORDER BY total_profit DESC
    `);
  }
}
