import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { InputFinancingService } from './input-financing.service';

@Controller('input-financing')
export class InputFinancingController {
  constructor(private readonly service: InputFinancingService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('farmer/:farmerId')
  findByFarmer(@Param('farmerId') id: string) {
    return this.service.findByFarmer(id);
  }

  @Get('stats')
  getStats() {
    return this.service.getStats();
  }

  @Post()
  create(@Body() dto: any) {
    return this.service.create(dto);
  }

  @Post('repay/:id')
  async repay(@Param('id') id: string, @Body() dto: { amount: number }) {
    return this.service.recordRepayment(id, dto.amount);
  }
}
