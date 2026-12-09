import { MarketplaceModule } from './marketplace/marketplace.module';
import { SecurityModule } from './security/security.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { MarketModule } from './market/market.module';
import { LeadsModule } from './leads/leads.module';
import { ReviewModule } from './review/review.module';
import { AgentsModule } from './agents/agents.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { FarmersModule } from './farmers/farmers.module';
import { IntakeReceiptsModule } from './intake-receipts/intake-receipts.module';
import { PaymentsModule } from './payments/payments.module';
import { CompanyStockModule } from './company-stock/company-stock.module';
import { BuyerAccountsModule } from './buyer-accounts/buyer-accounts.module';
import { AuthModule } from './auth/auth.module';
import { InputFinancingModule } from './input-financing/input-financing.module';
import { BuyersModule } from './buyers/buyers.module';
import { PricesModule } from './prices/prices.module';
import { WarehousesModule } from './warehouses/warehouses.module';
import { PriceHistoryModule } from './price-history/price-history.module';
import { BuyerPurchasesModule } from './buyer-purchases/buyer-purchases.module';
import { Farmer } from './farmers/entities/farmer.entity';
import { IntakeReceipt } from './intake-receipts/entities/intake-receipt.entity';
import { Payment } from './payments/entities/payment.entity';
import { CompanyStock } from './company-stock/entities/company-stock.entity';
import { BuyerAccount } from './buyer-accounts/entities/buyer-account.entity';

@Module({
  imports: [
    SecurityModule,
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      autoLoadEntities: true,
      synchronize: false,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    }),
    TypeOrmModule.forFeature([Farmer, IntakeReceipt, Payment, CompanyStock, BuyerAccount]),
    FarmersModule,
    IntakeReceiptsModule,
    PaymentsModule,
    CompanyStockModule,
    BuyerAccountsModule,
    AuthModule,
    InputFinancingModule,
    BuyersModule,
    PricesModule,
    WarehousesModule,
    PriceHistoryModule,
    BuyerPurchasesModule,
    AgentsModule,
    ReviewModule,
    LeadsModule,
    MarketModule,
    MarketplaceModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
