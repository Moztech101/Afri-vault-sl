import { Module } from '@nestjs/common';
import { MarketplaceController } from './marketplace.controller';
import { MyOrdersController } from './my-orders.controller';
import { ReceiptsController } from './receipts.controller';
import { FxController } from './fx.controller';
import { FxService } from './fx.service';
import { MarketplaceService } from './marketplace.service';

@Module({
  controllers: [MarketplaceController, MyOrdersController, ReceiptsController, FxController],
  providers: [MarketplaceService, FxService],
})
export class MarketplaceModule {}
