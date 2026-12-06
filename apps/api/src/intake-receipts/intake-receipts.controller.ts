import { Controller, Get, Post, Body, Param, NotFoundException } from '@nestjs/common';
import { IntakeReceiptsService } from './intake-receipts.service';

@Controller('intake-receipts')
export class IntakeReceiptsController {
  constructor(private readonly service: IntakeReceiptsService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('stats')
  getStats() {
    return this.service.getStats();
  }

  // Receipts not yet bought into company stock (used by the Trading page)
  @Get('unstocked')
  findUnstocked() {
    return this.service.findUnstocked();
  }

  @Get('farmer/:farmerId')
  findByFarmer(@Param('farmerId') id: string) {
    return this.service.findByFarmer(id);
  }

  @Get('verify/:receiptNumber')
  async verifyReceipt(@Param('receiptNumber') receiptNumber: string) {
    const receipt = await this.service.findByReceiptNumber(receiptNumber);
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: any) {
    return this.service.create(dto);
  }
}
