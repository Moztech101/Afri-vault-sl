import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { PricesService } from './prices.service';

@Controller('prices')
export class PricesController {
  constructor(private readonly pricesService: PricesService) {}

  @Get()
  findLatest() {
    return this.pricesService.findLatest();
  }

  @Get('crop/:cropType')
  findByCrop(@Param('cropType') cropType: string) {
    return this.pricesService.findByCrop(cropType);
  }

  @Post('seed')
  seed() {
    return this.pricesService.seedPrices();
  }

  @Post()
  create(@Body() data: any) {
    return this.pricesService.create(data);
  }
}
