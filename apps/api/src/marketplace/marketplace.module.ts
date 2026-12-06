import { Module } from '@nestjs/common';
import { MarketplaceController } from './marketplace.controller';
import { MyOrdersController } from './my-orders.controller';
import { MarketplaceService } from './marketplace.service';

@Module({
  controllers: [MarketplaceController, MyOrdersController],
  providers: [MarketplaceService],
})
export class MarketplaceModule {}
