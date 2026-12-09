import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Farmer } from '../farmers/entities/farmer.entity';
import { IntakeReceipt } from '../intake-receipts/entities/intake-receipt.entity';
import { Payment } from '../payments/entities/payment.entity';
import { StorageFee } from '../storage-fees/entities/storage-fee.entity';
import { CompanyStock } from '../company-stock/entities/company-stock.entity';
import { InputFinancing } from '../input-financing/entities/input-financing.entity';

const BUY = `COALESCE(purchase_price_per_kg, total_purchase_cost / NULLIF(net_weight_kg, 0))`;

// Name of one unit: "big bag", "small bag", "bag", "batta"
function unitName(crop: any, unit: string, size: number): string {
  if (unit === 'batta') return 'batta';
  if (String(crop || '').toLowerCase().includes('rice')) {
    if (size >= 50) return 'big bag';
    if (size <= 25) return 'small bag';
  }
  return 'bag';
}

// Adds up counts per unit name and writes them in words: "12 big bags · 3 battas"
function sayQuantity(parts: { label: string; count: number }[], looseKg: number): string {
  const sums = new Map<string, number>();
  parts.forEach((p) => sums.set(p.label, (sums.get(p.label) || 0) + p.count));
  const out: string[] = [];
  sums.forEach((count, label) => {
    if (count > 0) out.push(`${count.toLocaleString('en-US')} ${label}${count === 1 ? '' : 's'}`);
  });
  if (looseKg > 0) out.push(`${Math.round(looseKg).toLocaleString('en-US')} kg (old-style)`);
  return out.length ? out.join(' · ') : '0';
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Farmer) private readonly farmerRepo: Repository<Farmer>,
    @InjectRepository(IntakeReceipt) private readonly receiptRepo: Repository<IntakeReceipt>,
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(StorageFee) private readonly feeRepo: Repository<StorageFee>,
    @InjectRepository(CompanyStock) private readonly stockRepo: Repository<CompanyStock>,
    @InjectRepository(InputFinancing) private readonly loanRepo: Repository<InputFinancing>,
  ) {}

  // One broken table must not blank the whole dashboard
  private async one(repo: Repository<any>, sql: string): Promise<any> {
    try {
      const rows = await repo.query(sql);
      return rows[0] || {};
    } catch (e) {
      console.error('Dashboard query failed', e);
      return {};
    }
  }

  private async many(repo: Repository<any>, sql: string): Promise<any[]> {
    try {
      const rows = await repo.query(sql);
      return Array.isArray(rows) ? rows : [];
    } catch (e) {
      console.error('Dashboard query failed', e);
      return [];
    }
  }

  async getStats() {
    const farmers = await this.one(this.farmerRepo, `SELECT COUNT(*) AS count FROM farmers`);
    const receipts = await this.one(
      this.receiptRepo,
      `SELECT COUNT(*) AS count, COALESCE(SUM(total_value),0) AS value, COALESCE(SUM(net_weight_kg),0) AS kg FROM intake_receipts`,
    );
    const payments = await this.one(this.paymentRepo, `SELECT COALESCE(SUM(amount),0) AS total FROM payments`);
    const fees = await this.one(
      this.feeRepo,
      `SELECT COALESCE(SUM(total_fee),0) AS total,
              COALESCE(SUM(CASE WHEN status='paid' THEN total_fee ELSE 0 END),0) AS collected,
              COALESCE(SUM(CASE WHEN status<>'paid' THEN total_fee ELSE 0 END),0) AS due
       FROM storage_fees`,
    );
    const trading = await this.one(
      this.stockRepo,
      `SELECT COALESCE(SUM((selling_price_per_kg - ${BUY}) * net_weight_kg),0) AS profit,
              COALESCE(SUM(selling_price_per_kg * net_weight_kg),0) AS revenue,
              COUNT(*) AS sold_count
       FROM company_stock WHERE status = 'sold'`,
    );
    const inventory = await this.one(
      this.stockRepo,
      `SELECT COALESCE(SUM(total_purchase_cost),0) AS value, COALESCE(SUM(net_weight_kg),0) AS kg, COUNT(*) AS items
       FROM company_stock WHERE status = 'in_stock'`,
    );
    const financing = await this.one(
      this.loanRepo,
      `SELECT COALESCE(SUM(cost_price),0) AS invested, COALESCE(SUM(amount_repaid),0) AS repaid FROM input_financing`,
    );
    const orders = await this.one(
      this.stockRepo,
      `SELECT COUNT(CASE WHEN status='pending' THEN 1 END) AS waiting,
              COALESCE(SUM(CASE WHEN status='completed' THEN total_paid ELSE 0 END),0) AS paid
       FROM buyer_purchases`,
    );
    const unstocked = await this.one(
      this.receiptRepo,
      `SELECT COUNT(*) AS count FROM intake_receipts ir
       WHERE NOT EXISTS (SELECT 1 FROM company_stock cs WHERE cs.receipt_id::text = ir.id::text)`,
    );

    // Receipts in bags / battas (old receipts that only have kg are shown as kg)
    const recUnits = await this.many(
      this.receiptRepo,
      `SELECT crop_type, COALESCE(unit_label, 'bag') AS label, SUM(units)::numeric AS units
       FROM intake_receipts WHERE COALESCE(units, 0) > 0 GROUP BY crop_type, COALESCE(unit_label, 'bag')`,
    );
    const recLoose = await this.one(
      this.receiptRepo,
      `SELECT COALESCE(SUM(net_weight_kg),0) AS kg FROM intake_receipts WHERE COALESCE(units, 0) = 0`,
    );
    // Stock in bags / battas = whole units that fit in each lot
    const stockUnits = await this.many(
      this.stockRepo,
      `SELECT crop_type, sell_unit, unit_size, SUM(FLOOR(net_weight_kg / unit_size))::numeric AS units
       FROM company_stock WHERE status = 'in_stock' AND COALESCE(unit_size, 0) > 0
       GROUP BY crop_type, sell_unit, unit_size`,
    );
    const stockLoose = await this.one(
      this.stockRepo,
      `SELECT COALESCE(SUM(net_weight_kg),0) AS kg FROM company_stock WHERE status = 'in_stock' AND COALESCE(unit_size, 0) = 0`,
    );

    const n = (v: any) => Number(v) || 0;
    return {
      farmers: { total: n(farmers.count) },
      receipts: {
        total: n(receipts.count),
        value: n(receipts.value),
        kg: n(receipts.kg),
        quantity: sayQuantity(
          recUnits.map((r: any) => ({ label: String(r.label || 'bag'), count: n(r.units) })),
          n(recLoose.kg),
        ),
        waitingToBuy: n(unstocked.count),
      },
      payments: { total: n(payments.total) },
      storageFees: { total: n(fees.total), collected: n(fees.collected), due: n(fees.due) },
      trading: { profit: n(trading.profit), revenue: n(trading.revenue), soldCount: n(trading.sold_count) },
      inventory: {
        value: n(inventory.value),
        kg: n(inventory.kg),
        items: n(inventory.items),
        quantity: sayQuantity(
          stockUnits.map((r: any) => ({ label: unitName(r.crop_type, String(r.sell_unit || ''), n(r.unit_size)), count: n(r.units) })),
          n(stockLoose.kg),
        ),
      },
      financing: { invested: n(financing.invested), repaid: n(financing.repaid) },
      marketplace: { ordersWaiting: n(orders.waiting), paid: n(orders.paid) },
      totalRevenue: n(fees.collected) + n(trading.profit) + n(financing.repaid),
    };
  }
}
