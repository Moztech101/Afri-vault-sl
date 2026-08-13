import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { MarketplaceService } from './marketplace.service';

@Controller('marketplace')
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Get('listings')
  getListings() {
    return this.marketplaceService.getListings();
  }

  @Get('listings/:id')
  getListingDetail(@Param('id') id: string) {
    return this.marketplaceService.getListingDetail(id);
  }

  @Post('inquiry')
  createInquiry(@Body() data: any) {
    return this.marketplaceService.createInquiry(data);
  }

  @Post('login')
  login(@Body() dto: any) {
    return this.marketplaceService.login(dto);
  }
}
