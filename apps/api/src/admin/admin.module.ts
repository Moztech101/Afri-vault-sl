import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntakeReceipt } from '../intake/entities/intake-receipt.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { Farmer } from '../farmers/entities/farmer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([IntakeReceipt, Warehouse, Farmer])],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
