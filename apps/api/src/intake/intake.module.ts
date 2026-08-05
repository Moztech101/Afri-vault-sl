import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { IntakeService } from './intake.service';
import { IntakeController } from './intake.controller';

@Module({
  imports: [TypeOrmModule.forFeature([IntakeReceipt])],
  controllers: [IntakeController],
  providers: [IntakeService],
})
export class IntakeModule {}
