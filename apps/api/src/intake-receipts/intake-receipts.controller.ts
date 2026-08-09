import { Controller, Get, Post, Body, Param, NotFoundException } from '@nestjs/common';
import { IntakeReceiptsService } from './intake-receipts.service';
import { CreateIntakeReceiptDto } from './dto/create-intake-receipt.dto';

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
  create(@Body() dto: CreateIntakeReceiptDto) {
    return this.service.create(dto);
  }
}
