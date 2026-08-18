import { Controller, Get, Post, Body } from '@nestjs/common';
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

  @Get('health')
  health() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Post('auth/login')
  async adminLogin(@Body() body: { username: string; password: string }) {
    if (body.username === 'admin' && body.password === 'agrivault2026') {
      return {
        success: true,
        admin: {
          id: 'owner-001',
          username: 'admin',
          fullName: 'AgriVault Owner',
          role: 'owner',
        },
      };
    }
    return { success: false, message: 'Invalid username or password' };
  }

  @Get('dashboard/stats')
  async getStats() {
    const farmers = await this.farmerRepo.count();
    const receipts = await this.receiptRepo.count();
    const payments = await this.paymentRepo.find();
    const stock = await this.stockRepo.find({ where: { status: 'in_stock' } });
    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const inventoryValue = stock.reduce((sum, s) => sum + (Number(s.netWeightKg || 0) * Number(s.purchasePricePerKg || 0)), 0);
    return {
      farmers: { total: farmers },
      receipts: { total: receipts },
      payments: { total: payments.length, totalAmount: totalRevenue },
      inventory: { total: stock.length, value: inventoryValue },
      totalRevenue: totalRevenue,
    };
  }
}
