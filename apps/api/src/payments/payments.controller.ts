import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('farmer/:farmerId')
  findByFarmer(@Param('farmerId') id: string) {
    return this.service.findByFarmer(id);
  }

  @Get('receipt/:receiptId')
  findByReceipt(@Param('receiptId') id: string) {
    return this.service.findByReceipt(id);
  }

  @Get('farmer/:farmerId/total')
  async getTotalPaid(@Param('farmerId') id: string) {
    const total = await this.service.getTotalPaidByFarmer(id);
    return { farmerId: id, totalPaid: total };
  }

  @Post()
  create(@Body() dto: CreatePaymentDto) {
    return this.service.create(dto);
  }
}
