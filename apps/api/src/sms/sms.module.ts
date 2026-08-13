import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SmsLog } from './entities/sms-log.entity';
import { Farmer } from '../farmers/entities/farmer.entity';
import { SmsService } from './sms.service';
import { SmsController } from './sms.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SmsLog, Farmer])],
  controllers: [SmsController],
  providers: [SmsService],
  exports: [SmsService],
})
export class SmsModule {}
