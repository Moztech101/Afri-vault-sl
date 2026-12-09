import { Controller, Get, Headers, Query } from '@nestjs/common';
import { PriceHistoryService } from './price-history.service';

@Controller('price-history')
export class PriceHistoryController {
  constructor(private readonly service: PriceHistoryService) {}

  @Get('trends')
  getTrends(@Query('crop') crop?: string, @Headers('x-admin-id') adminId?: string) {
    return this.service.getPriceTrends(crop, adminId);
  }

  @Get('current')
  getCurrent(@Headers('x-admin-id') adminId?: string) {
    return this.service.getCurrentPrices(adminId);
  }

  @Get('changes')
  getChanges(@Headers('x-admin-id') adminId?: string) {
    return this.service.getPriceChange(adminId);
  }
}
