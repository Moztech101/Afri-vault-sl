import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { IntakeController } from './intake.controller';
import { IntakeService } from './intake.service';
import { GradingService } from './grading.service';
import { PayoutService } from './payout.service';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { GradeTier } from './entities/grade-tier.entity';
import { CropType } from './entities/crop-type.entity';
import { Farmer } from '../farmers/entities/farmer.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([IntakeReceipt, GradeTier, CropType, Farmer, Warehouse]),
    BullModule.registerQueue({ name: 'momo' }),
  ],
  controllers: [IntakeController],
  providers: [IntakeService, GradingService, PayoutService],
  exports: [IntakeService, GradingService, PayoutService],
})
export class IntakeModule {}
