import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyStock } from './entities/company-stock.entity';
import { CompanyStockService } from './company-stock.service';
import { CompanyStockController } from './company-stock.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyStock])],
  controllers: [CompanyStockController],
  providers: [CompanyStockService],
  exports: [CompanyStockService],
})
export class CompanyStockModule {}
