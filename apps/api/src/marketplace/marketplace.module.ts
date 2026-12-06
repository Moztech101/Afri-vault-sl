import { Module } from '@nestjs/common';
import { MarketplaceController } from './marketplace.controller';
import { MyOrdersController } from './my-orders.controller';
import { ReceiptsController } from './receipts.controller';
import { AdminToolsController } from './admin-tools.controller';
import { MarketplaceService } from './marketplace.service';

@Module({
  controllers: [MarketplaceController, MyOrdersController, ReceiptsController, AdminToolsController],
  providers: [MarketplaceService],
})
export class MarketplaceModule {}
