import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';

// Existing modules
import { FarmersModule } from './farmers/farmers.module';

// New modules
import { IntakeReceiptsModule } from './intake-receipts/intake-receipts.module';
import { PricesModule } from './prices/prices.module';
import { WarehousesModule } from './warehouses/warehouses.module';

// Entities
import { Farmer } from './farmers/entities/farmer.entity';
import { IntakeReceipt } from './intake-receipts/entities/intake-receipt.entity';
import { Price } from './prices/entities/price.entity';
import { Warehouse } from './warehouses/entities/warehouse.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [Farmer, IntakeReceipt, Price, Warehouse],
      synchronize: true,
      ssl: { rejectUnauthorized: false },
    }),
    FarmersModule,
    IntakeReceiptsModule,
    PricesModule,
    WarehousesModule,
  ],
})
export class AppModule {}
