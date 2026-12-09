import { Controller, Get, Post, Delete, Body, Param, Headers } from '@nestjs/common';
import { MarketService } from './market.service';

@Controller('market-prices')
export class MarketController {
  constructor(private readonly svc: MarketService) {}

  @Get('board')
  board(@Headers('x-admin-id') adminId: string) {
    return this.svc.board(adminId);
  }

  @Get('recent')
  recent(@Headers('x-admin-id') adminId: string) {
    return this.svc.recent(adminId);
  }

  @Post()
  add(@Headers('x-admin-id') adminId: string, @Body() body: any) {
    return this.svc.add(adminId, body);
  }

  @Delete(':id')
  remove(@Headers('x-admin-id') adminId: string, @Param('id') id: string) {
    return this.svc.remove(adminId, id);
  }
}
