import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BuyerPurchase } from './entities/buyer-purchase.entity';
import { BuyerPurchasesService } from './buyer-purchases.service';
import { BuyerPurchasesController } from './buyer-purchases.controller';

@Module({
  imports: [TypeOrmModule.forFeature([BuyerPurchase])],
  controllers: [BuyerPurchasesController],
  providers: [BuyerPurchasesService],
  exports: [BuyerPurchasesService],
})
export class BuyerPurchasesModule {}
