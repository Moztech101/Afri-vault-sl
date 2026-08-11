import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InputFinancing } from './entities/input-financing.entity';
import { InputFinancingService } from './input-financing.service';
import { InputFinancingController } from './input-financing.controller';

@Module({
  imports: [TypeOrmModule.forFeature([InputFinancing])],
  controllers: [InputFinancingController],
  providers: [InputFinancingService],
  exports: [InputFinancingService],
})
export class InputFinancingModule {}
