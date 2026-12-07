import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyStock } from './entities/company-stock.entity';

// Profit on a sold row, falling back to cost / kg when there is no per-kg buy price
const BUY_PRICE = `COALESCE(cs.purchase_price_per_kg, cs.total_purchase_cost / NULLIF(cs.net_weight_kg, 0))`;
const rowsOf = (r: any): any[] =>
  Array.isArray(r) && r.length === 2 && Array.isArray(r[0]) && typeof r[1] === 'number' ? r[0] : r;

@Injectable()
export class CompanyStockService {
  constructor(@InjectRepository(CompanyStock) private readonly repo: Repository<CompanyStock>) {}

  async findAll() {
    return this.repo.query(`
      SELECT cs.*,
        w.warehouse_name AS warehouse_name,
        CASE WHEN cs.status = 'sold'
          THEN (cs.selling_price_per_kg - ${BUY_PRICE}) * cs.net_weight_kg
          ELSE NULL END AS profit_loss
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id::text = w.id::text
      ORDER BY cs.created_at DESC
    `);
  }

  async findInStock() {
    return this.repo.query(`
      SELECT cs.*, w.warehouse_name AS warehouse_name
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id::text = w.id::text
      WHERE cs.status = 'in_stock'
      ORDER BY cs.created_at DESC
    `);
  }

  async findById(id: string) {
    const result = await this.repo.query(`SELECT * FROM company_stock WHERE id::text = $1`, [id]);
    return result[0] || null;
  }

  async create(dto: any) {
    let cropType = dto.cropType ?? dto.crop_type ?? null;
    let variety = dto.variety ?? null;
    let netWeightKg = dto.netWeightKg ?? dto.net_weight_kg ?? null;
    let purchasePrice = dto.purchasePricePerKg ?? dto.purchase_price_per_kg ?? null;
    const receiptId = dto.receiptId ?? dto.receipt_id ?? null;

    // Fill any gaps from the intake receipt, so stock never loses its crop
    if (receiptId && (!cropType || !netWeightKg || !purchasePrice)) {
      const rows = await this.repo.query(
        `SELECT crop_type, variety, net_weight_kg, price_per_kg FROM intake_receipts WHERE id::text = $1`,
        [String(receiptId)],
      );
      const r = rows[0];
      if (r) {
        cropType = cropType || r.crop_type;
        variety = variety || r.variety;
        netWeightKg = netWeightKg || r.net_weight_kg;
        purchasePrice = purchasePrice || r.price_per_kg;
      }
    }

    const totalCost =
      dto.totalPurchaseCost ??
      dto.total_purchase_cost ??
      (netWeightKg && purchasePrice ? Number(netWeightKg) * Number(purchasePrice) : null);

    const result = await this.repo.query(
      `INSERT INTO company_stock
       (crop_type, variety, net_weight_kg, purchase_price_per_kg, selling_price_per_kg, total_purchase_cost, status, warehouse_id, receipt_id, product_image)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [
        cropType,
        variety,
        netWeightKg,
        purchasePrice || null,
        dto.sellingPricePerKg || null,
        totalCost,
        dto.status || 'in_stock',
        dto.warehouseId || dto.warehouse_id || null,
        receiptId,
        dto.productImage || null,
      ],
    );
    return result[0];
  }

  // Buy a farmer's receipt into company stock. A receipt can be bought only once.
  async purchaseFromFarmer(dto: any) {
    const receiptId = dto?.receiptId ?? dto?.receipt_id;
    if (!receiptId) throw new BadRequestException('Choose a receipt to buy');

    const already = await this.repo.query(`SELECT id FROM company_stock WHERE receipt_id::text = $1 LIMIT 1`, [String(receiptId)]);
    if (already.length) throw new BadRequestException('This receipt is already in company stock');

    const rows = await this.repo.query(
      `SELECT id, crop_type, variety, net_weight_kg, price_per_kg, warehouse_id, unit_size FROM intake_receipts WHERE id::text = $1`,
      [String(receiptId)],
    );
    const r = rows[0];
    if (!r) throw new NotFoundException('Receipt not found');

    // The price can be given per bag (when the receipt was made in bags) or per kg
    const size = Number(r.unit_size) || 0;
    const perBag = Number(dto?.purchasePricePerUnit);
    const price = size > 0 && perBag > 0 ? perBag / size : Number(dto?.purchasePricePerKg) || Number(r.price_per_kg) || 0;
    const kg = Number(r.net_weight_kg) || 0;
    if (!(kg > 0)) throw new BadRequestException('This receipt has no weight recorded');
    if (!(price > 0)) throw new BadRequestException('Enter the price per kg you are paying the farmer');

    return this.create({
      cropType: r.crop_type,
      variety: r.variety,
      netWeightKg: kg,
      purchasePricePerKg: price,
      sellingPricePerKg: dto?.sellingPricePerKg || null,
      totalPurchaseCost: kg * price,
      status: 'in_stock',
      warehouseId: r.warehouse_id,
      receiptId: r.id,
    });
  }

  async sellStock(id: string, dto: any) {
    const price = Number(dto?.sellingPricePerKg);
    if (!dto?.buyerId || !isFinite(price) || price <= 0) {
      throw new BadRequestException('A buyer and a valid selling price are required');
    }

    // Only an item that is still in stock can be sold, and only once
     const rows = rowsOf(await this.repo.query(
      `UPDATE company_stock
       SET status = 'sold', buyer_id = $1, selling_price_per_kg = $2, sale_date = NOW()
       WHERE id::text = $3 AND status = 'in_stock'
       RETURNING *`,
      [dto.buyerId, price, id],
    ));
    if (!rows.length) throw new NotFoundException('Stock not found or already sold');

    const s = rows[0];
    const kg = Number(s.net_weight_kg) || 0;
    const buy =
      Number(s.purchase_price_per_kg) || (kg > 0 ? (Number(s.total_purchase_cost) || 0) / kg : 0);
    const profit = (price - buy) * kg;
    const marginPercent = buy > 0 ? ((price - buy) / buy) * 100 : 0;

    return { success: true, id: s.id, profit, marginPercent, revenue: price * kg };
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT
        COUNT(*) AS total_items,
        COALESCE(SUM(net_weight_kg), 0) AS total_kg,
        COALESCE(SUM(total_purchase_cost), 0) AS total_cost,
        COALESCE(SUM(total_purchase_cost), 0) AS total_invested,
        COALESCE(SUM(CASE WHEN status = 'sold' THEN selling_price_per_kg * net_weight_kg ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN status = 'sold'
          THEN (selling_price_per_kg - COALESCE(purchase_price_per_kg, total_purchase_cost / NULLIF(net_weight_kg, 0))) * net_weight_kg
          ELSE 0 END), 0) AS total_profit,
        COALESCE(SUM(CASE WHEN status = 'in_stock' THEN total_purchase_cost ELSE 0 END), 0) AS inventory_value,
        COUNT(CASE WHEN status = 'in_stock' THEN 1 END) AS in_stock_count,
        COUNT(CASE WHEN status = 'sold' THEN 1 END) AS sold_count
      FROM company_stock
    `);
    return result[0];
  }

  async getProfitByCrop() {
    return this.repo.query(`
      SELECT
        crop_type,
        COUNT(*) AS items,
        COUNT(CASE WHEN status = 'sold' THEN 1 END) AS trades,
        COALESCE(SUM(net_weight_kg), 0) AS total_kg,
        COALESCE(SUM(total_purchase_cost), 0) AS total_cost,
        COALESCE(SUM(CASE WHEN status = 'sold' THEN selling_price_per_kg * net_weight_kg ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN status = 'sold'
          THEN (selling_price_per_kg - COALESCE(purchase_price_per_kg, total_purchase_cost / NULLIF(net_weight_kg, 0))) * net_weight_kg
          ELSE 0 END), 0) AS profit,
        COALESCE(SUM(CASE WHEN status = 'sold'
          THEN (selling_price_per_kg - COALESCE(purchase_price_per_kg, total_purchase_cost / NULLIF(net_weight_kg, 0))) * net_weight_kg
          ELSE 0 END), 0) AS total_profit
      FROM company_stock
      GROUP BY crop_type
      ORDER BY total_profit DESC
    `);
  }
}
