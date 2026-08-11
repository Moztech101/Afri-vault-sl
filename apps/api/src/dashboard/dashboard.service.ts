import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Farmer } from '../farmers/entities/farmer.entity';
import { IntakeReceipt } from '../intake-receipts/entities/intake-receipt.entity';
import { Payment } from '../payments/entities/payment.entity';
import { StorageFee } from '../storage-fees/entities/storage-fee.entity';
import { CompanyStock } from '../company-stock/entities/company-stock.entity';
import { InputFinancing } from '../input-financing/entities/input-financing.entity';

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

  async getStats() {
    const farmers = await this.farmerRepo.query(`SELECT COUNT(*) as count FROM farmers`);
    const receipts = await this.receiptRepo.query(`SELECT COUNT(*) as count, COALESCE(SUM(gross_value),0) as value FROM intake_receipts`);
    const payments = await this.paymentRepo.query(`SELECT COALESCE(SUM(amount_paid),0) as total FROM payments`);
    const storageFees = await this.feeRepo.query(`SELECT COALESCE(SUM(total_fee),0) as total, COALESCE(SUM(CASE WHEN status='paid' THEN total_fee ELSE 0 END),0) as collected FROM storage_fees`);
    const trading = await this.stockRepo.query(`SELECT COALESCE(SUM(profit_loss),0) as profit, COUNT(CASE WHEN status='sold' THEN 1 END) as sold_count FROM company_stock WHERE status='sold'`);
    const inventory = await this.stockRepo.query(`SELECT COALESCE(SUM(total_purchase_cost),0) as value, COUNT(*) as items FROM company_stock WHERE status='in_stock'`);
    const financing = await this.loanRepo.query(`SELECT COALESCE(SUM(cost_price),0) as invested, COALESCE(SUM(amount_repaid),0) as repaid FROM input_financing`);
    
    return {
      farmers: { total: Number(farmers[0].count) },
      receipts: { total: Number(receipts[0].count), value: Number(receipts[0].value) },
      payments: { total: Number(payments[0].total) },
      storageFees: { total: Number(storageFees[0].total), collected: Number(storageFees[0].collected) },
      trading: { profit: Number(trading[0].profit), soldCount: Number(trading[0].sold_count) },
      inventory: { value: Number(inventory[0].value), items: Number(inventory[0].items) },
      financing: { invested: Number(financing[0].invested), repaid: Number(financing[0].repaid) },
      totalRevenue: Number(storageFees[0].collected) + Number(trading[0].profit) + Number(financing[0].repaid),
    };
  }
}
