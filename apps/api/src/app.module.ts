import { BuyerAccountsModule } from './buyer-accounts/buyer-accounts.module';
import { BuyerPurchasesModule } from './buyer-purchases/buyer-purchases.module';
import { PriceHistoryModule } from './price-history/price-history.module';
import { SmsModule } from './sms/sms.module';
import { PaymentsModule } from './payments/payments.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { FarmersModule } from './farmers/farmers.module';
import { IntakeReceiptsModule } from './intake-receipts/intake-receipts.module';
import { PricesModule } from './prices/prices.module';
import { WarehousesModule } from './warehouses/warehouses.module';
import { Farmer } from './farmers/entities/farmer.entity';
import { IntakeReceipt } from './intake-receipts/entities/intake-receipt.entity';
import { Price } from './prices/entities/price.entity';
import { Warehouse } from './warehouses/entities/warehouse.entity';
import { StorageFeesModule } from './storage-fees/storage-fees.module';
import { AuthModule } from './auth/auth.module';
import { CompanyStockModule } from './company-stock/company-stock.module';
import { BuyersModule } from './buyers/buyers.module';
import { InputFinancingModule } from './input-financing/input-financing.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [Farmer, IntakeReceipt, Price, Warehouse],
      synchronize: false,
      ssl: { rejectUnauthorized: false },
    }),
    FarmersModule,
    IntakeReceiptsModule,
    PaymentsModule,
    PricesModule,
    WarehousesModule,
    SmsModule,
    StorageFeesModule,
    AuthModule,
    CompanyStockModule,
    BuyersModule,
    InputFinancingModule,
    DashboardModule,
    BuyerAccountsModule,
    BuyerPurchasesModule,
    PriceHistoryModule,
  ],
})
export class AppModule {}
