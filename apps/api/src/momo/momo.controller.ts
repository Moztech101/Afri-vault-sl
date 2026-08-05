import { Controller, Post, Body, Get } from '@nestjs/common';
import { MomoService } from './momo.service';

@Controller('momo')
export class MomoController {
  constructor(private readonly momoService: MomoService) {}

  @Get('status')
  getStatus() {
    return this.momoService.getStatus();
  }

  @Post('disburse')
  disburse(@Body() data: any) {
    return this.momoService.disburse(data);
  }

  @Post('verify')
  verifyPayment(@Body() data: any) {
    return this.momoService.verifyPayment(data);
  }
}
