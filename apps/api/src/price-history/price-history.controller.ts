import { Controller, Get, Query } from '@nestjs/common';
import { PriceHistoryService } from './price-history.service';

@Controller('price-history')
export class PriceHistoryController {
  constructor(private readonly service: PriceHistoryService) {}

  @Get('trends')
  getTrends(@Query('crop') crop?: string) {
    return this.service.getPriceTrends(crop);
  }

  @Get('current')
  getCurrent() {
    return this.service.getCurrentPrices();
  }

  @Get('changes')
  getChanges() {
    return this.service.getPriceChange();
  }
}
