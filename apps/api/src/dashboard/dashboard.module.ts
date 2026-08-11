import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Farmer } from '../farmers/entities/farmer.entity';
import { IntakeReceipt } from '../intake-receipts/entities/intake-receipt.entity';
import { Payment } from '../payments/entities/payment.entity';
import { StorageFee } from '../storage-fees/entities/storage-fee.entity';
import { CompanyStock } from '../company-stock/entities/company-stock.entity';
import { InputFinancing } from '../input-financing/entities/input-financing.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Farmer, IntakeReceipt, Payment, StorageFee, CompanyStock, InputFinancing])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
