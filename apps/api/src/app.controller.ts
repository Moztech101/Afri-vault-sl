import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Farmer } from './farmers/entities/farmer.entity';
import { IntakeReceipt } from './intake-receipts/entities/intake-receipt.entity';
import { Payment } from './payments/entities/payment.entity';
import { CompanyStock } from './company-stock/entities/company-stock.entity';

@Controller()
export class AppController {
  constructor(
    @InjectRepository(Farmer) private farmerRepo: Repository<Farmer>,
    @InjectRepository(IntakeReceipt) private receiptRepo: Repository<IntakeReceipt>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
    @InjectRepository(CompanyStock) private stockRepo: Repository<CompanyStock>,
  ) {}

  // Public home-page numbers: counts only. Revenue and stock value are never shown here.
  @Get('public/stats')
  async publicStats() {
    const farmers = await this.farmerRepo.count();
    const receipts = await this.receiptRepo.count();
    const lots = await this.stockRepo.count({ where: { status: 'in_stock' } });
    let warehouses = 0;
    try {
      const w = await this.stockRepo.query(`SELECT COUNT(*)::int AS n FROM warehouses`);
      warehouses = w[0]?.n || 0;
    } catch {}
    return { farmers, receipts, lotsInStock: lots, warehouses };
  }

  @Get('health')
  health() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
