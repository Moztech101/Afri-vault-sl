import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { BuyerPurchasesService } from './buyer-purchases.service';

@Controller('buyer-purchases')
export class BuyerPurchasesController {
  constructor(private readonly service: BuyerPurchasesService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('buyer/:buyerAccountId')
  findByBuyer(@Param('buyerAccountId') id: string) {
    return this.service.findByBuyer(id);
  }

  @Get('stats')
  getStats() {
    return this.service.getStats();
  }

  @Get('commission-by-crop')
  getCommissionByCrop() {
    return this.service.getCommissionByCrop();
  }

  @Post()
  create(@Body() dto: any) {
    return this.service.createPurchase(dto);
  }
}
