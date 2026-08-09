import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './entities/payment.entity';
import { Farmer } from '../farmers/entities/farmer.entity';
import { SmsLog } from '../sms/entities/sms-log.entity';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { SmsService } from '../sms/sms.service';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Farmer, SmsLog])],
  controllers: [PaymentsController],
  providers: [PaymentsService, SmsService],
})
export class PaymentsModule {}
