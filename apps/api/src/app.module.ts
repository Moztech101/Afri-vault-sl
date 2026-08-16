import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { FarmersModule } from './farmers/farmers.module';
import { IntakeReceiptsModule } from './intake-receipts/intake-receipts.module';
import { PaymentsModule } from './payments/payments.module';
import { CompanyStockModule } from './company-stock/company-stock.module';
import { BuyerAccountsModule } from './buyer-accounts/buyer-accounts.module';
import { Farmer } from './farmers/entities/farmer.entity';
import { IntakeReceipt } from './intake-receipts/entities/intake-receipt.entity';
import { Payment } from './payments/entities/payment.entity';
import { CompanyStock } from './company-stock/entities/company-stock.entity';
import { BuyerAccount } from './buyer-accounts/entities/buyer-account.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      autoLoadEntities: true,
      synchronize: true,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    }),
    TypeOrmModule.forFeature([Farmer, IntakeReceipt, Payment, CompanyStock, BuyerAccount]),
    FarmersModule,
    IntakeReceiptsModule,
    PaymentsModule,
    CompanyStockModule,
    BuyerAccountsModule,
  ],
  controllers: [AppController],  // <-- MUST include this
  providers: [],
})
export class AppModule {}