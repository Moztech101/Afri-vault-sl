import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { IntakeReceiptsService } from './intake-receipts.service';
import { CreateIntakeReceiptDto } from './dto/create-intake-receipt.dto';

@Controller('intake-receipts')
export class IntakeReceiptsController {
  constructor(private readonly receiptsService: IntakeReceiptsService) {}

  @Get()
  findAll() {
    return this.receiptsService.findAll();
  }

  @Get('stats')
  getStats() {
    return this.receiptsService.getStats();
  }

  @Get('farmer/:farmerId')
  findByFarmer(@Param('farmerId') farmerId: string) {
    return this.receiptsService.findByFarmer(farmerId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.receiptsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateIntakeReceiptDto) {
    return this.receiptsService.create(dto);
  }
}
