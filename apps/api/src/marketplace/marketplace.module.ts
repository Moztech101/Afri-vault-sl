import { Module } from '@nestjs/common';
import { MarketplaceController } from './marketplace.controller';
import { MyOrdersController } from './my-orders.controller';
import { ReceiptsController } from './receipts.controller';
import { MarketplaceService } from './marketplace.service';

@Module({
  controllers: [MarketplaceController, MyOrdersController, ReceiptsController],
  providers: [MarketplaceService],
})
export class MarketplaceModule {}
