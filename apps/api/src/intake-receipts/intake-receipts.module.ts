import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntakeReceiptsService } from './intake-receipts.service';
import { IntakeReceiptsController } from './intake-receipts.controller';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { Farmer } from '../farmers/entities/farmer.entity';
import { SmsModule } from '../sms/sms.module';
import { StorageFeesModule } from '../storage-fees/storage-fees.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([IntakeReceipt, Farmer]),
    SmsModule,
    StorageFeesModule,
  ],
  controllers: [IntakeReceiptsController],
  providers: [IntakeReceiptsService],
  exports: [IntakeReceiptsService],
})
export class IntakeReceiptsModule {}
