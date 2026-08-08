
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntakeReceiptsService } from './intake-receipts.service';
import { IntakeReceiptsController } from './intake-receipts.controller';
import { IntakeReceipt } from './entities/intake-receipt.entity';

@Module({
  imports: [TypeOrmModule.forFeature([IntakeReceipt])],
  controllers: [IntakeReceiptsController],
  providers: [IntakeReceiptsService],
})
export class IntakeReceiptsModule {}
