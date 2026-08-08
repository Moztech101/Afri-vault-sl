
import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { PricesService } from './prices.service';

@Controller('prices')
export class PricesController {
  constructor(private readonly service: PricesService) {}
  @Get() findLatest() { return this.service.findLatest(); }
  @Get('crop/:cropType') findByCrop(@Param('cropType') t: string) { return this.service.findByCrop(t); }
  @Post('seed') seed() { return this.service.seedPrices(); }
  @Post() create(@Body() data: any) { return this.service.create(data); }
}
