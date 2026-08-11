import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { CompanyStockService } from './company-stock.service';

@Controller('company-stock')
export class CompanyStockController {
  constructor(private readonly service: CompanyStockService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('in-stock')
  findInStock() {
    return this.service.findInStock();
  }

  @Get('stats')
  getStats() {
    return this.service.getStats();
  }

  @Get('profit-by-crop')
  getProfitByCrop() {
    return this.service.getProfitByCrop();
  }

  @Post('purchase')
  async purchase(@Body() dto: any) {
    return this.service.purchaseFromFarmer(dto);
  }

  @Post('sell/:id')
  async sell(@Param('id') id: string, @Body() dto: any) {
    return this.service.sellStock(id, dto);
  }
}
