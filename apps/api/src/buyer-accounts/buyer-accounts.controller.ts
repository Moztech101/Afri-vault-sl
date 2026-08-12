import { Controller, Get, Post, Body, Param, UnauthorizedException } from '@nestjs/common';
import { BuyerAccountsService } from './buyer-accounts.service';

@Controller('buyer-accounts')
export class BuyerAccountsController {
  constructor(private readonly service: BuyerAccountsService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Post('register')
  async register(@Body() dto: any) {
    try {
      const buyer = await this.service.register(dto);
      return { success: true, buyer, token: buyer.id };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  }

  @Post('login')
  async login(@Body() dto: { phone: string; password: string }) {
    try {
      const buyer = await this.service.login(dto.phone, dto.password);
      return { success: true, buyer, token: buyer.id };
    } catch (e) {
      throw new UnauthorizedException('Invalid credentials');
    }
  }
}
