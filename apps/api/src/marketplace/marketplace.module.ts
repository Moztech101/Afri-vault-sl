import { Module } from '@nestjs/common';
import { MarketplaceController } from './marketplace.controller';
import { MarketplaceService } from './marketplace.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntakeReceipt } from '../intake/entities/intake-receipt.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { Farmer } from '../farmers/entities/farmer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([IntakeReceipt, Warehouse, Farmer])],
  controllers: [MarketplaceController],
  providers: [MarketplaceService],
})
export class MarketplaceModule {}
