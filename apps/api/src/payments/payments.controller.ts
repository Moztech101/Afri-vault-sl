import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  findAll() {
    return this.paymentsService.findAll();
  }

  @Get('farmer/:farmerId')
  findByFarmer(@Param('farmerId') id: string) {
    return this.paymentsService.findByFarmer(id);
  }

  @Get('receipt/:receiptId')
  findByReceipt(@Param('receiptId') id: string) {
    return this.paymentsService.findByReceipt(id);
  }

  @Get('total/:farmerId')
  getTotalPaidByFarmer(@Param('farmerId') id: string) {
    return this.paymentsService.getTotalPaidByFarmer(id);
  }

  @Post()
  create(@Body() dto: any) {
    return this.paymentsService.create(dto);
  }
}
