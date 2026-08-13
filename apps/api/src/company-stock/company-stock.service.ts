import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyStock } from './entities/company-stock.entity';

@Injectable()
export class CompanyStockService {
  constructor(@InjectRepository(CompanyStock) private readonly repo: Repository<CompanyStock>) {}

  async findAll() {
    return this.repo.query(`
      SELECT cs.*, w.name as warehouse_name
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id = w.id
      ORDER BY cs.created_at DESC
    `);
  }

  async findInStock() {
    return this.repo.query(`
      SELECT cs.*, w.name as warehouse_name
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id = w.id
      WHERE cs.status = 'in_stock'
      ORDER BY cs.created_at DESC
    `);
  }

  async findById(id: string) {
    const result = await this.repo.query(`SELECT * FROM company_stock WHERE id = $1`, [id]);
    return result[0] || null;
  }

  async create(dto: any) {
    const result = await this.repo.query(
      `INSERT INTO company_stock 
       (crop_type, variety, net_weight_kg, purchase_price_per_kg, selling_price_per_kg, total_purchase_cost, status, warehouse_id, receipt_id, product_image)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [
        dto.cropType,
        dto.variety,
        dto.netWeightKg,
        dto.purchasePricePerKg || null,
        dto.sellingPricePerKg || null,
        dto.totalPurchaseCost || null,
        dto.status || 'in_stock',
        dto.warehouseId || null,
        dto.receiptId || null,
        dto.productImage || null,
      ]
    );
    return result[0];
  }

  async purchaseFromFarmer(dto: any) {
    // Buy from farmer and add to company stock
    const totalCost = Number(dto.netWeightKg) * Number(dto.purchasePricePerKg);
    return this.create({
      cropType: dto.cropType,
      variety: dto.variety,
      netWeightKg: dto.netWeightKg,
      purchasePricePerKg: dto.purchasePricePerKg,
      sellingPricePerKg: dto.sellingPricePerKg || null,
      totalPurchaseCost: totalCost,
      status: 'in_stock',
      warehouseId: dto.warehouseId,
      receiptId: dto.receiptId,
    });
  }

  async sellStock(id: string, dto: any) {
    await this.repo.query(
      `UPDATE company_stock 
       SET status = 'sold', buyer_id = $1, selling_price_per_kg = $2, sale_date = NOW() 
       WHERE id = $3`,
      [dto.buyerId, dto.sellingPricePerKg, id]
    );
    return { success: true };
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT 
        COUNT(*) as total_items,
        COALESCE(SUM(net_weight_kg), 0) as total_kg,
        COALESCE(SUM(total_purchase_cost), 0) as total_cost,
        COUNT(CASE WHEN status = 'in_stock' THEN 1 END) as in_stock_count,
        COUNT(CASE WHEN status = 'sold' THEN 1 END) as sold_count
      FROM company_stock
    `);
    return result[0];
  }

  async getProfitByCrop() {
    return this.repo.query(`
      SELECT 
        crop_type,
        COALESCE(SUM(net_weight_kg), 0) as total_kg,
        COALESCE(SUM(total_purchase_cost), 0) as total_cost,
        COALESCE(SUM(CASE WHEN status = 'sold' THEN selling_price_per_kg * net_weight_kg ELSE 0 END), 0) as total_revenue,
        COALESCE(SUM(CASE WHEN status = 'sold' THEN (selling_price_per_kg - purchase_price_per_kg) * net_weight_kg ELSE 0 END), 0) as profit
      FROM company_stock
      GROUP BY crop_type
      ORDER BY profit DESC
    `);
  }
}
