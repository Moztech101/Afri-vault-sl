import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { Farmer } from '../farmers/entities/farmer.entity';
import { IntakeReceiptsService } from './intake-receipts.service';
import { IntakeReceiptsController } from './intake-receipts.controller';
import { SmsService } from '../sms/sms.service';
import { SmsLog } from '../sms/entities/sms-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([IntakeReceipt, Farmer, SmsLog])],
  controllers: [IntakeReceiptsController],
  providers: [IntakeReceiptsService, SmsService],
})
export class IntakeReceiptsModule {}
