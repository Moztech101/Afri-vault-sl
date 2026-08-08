
import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { IntakeReceiptsService } from './intake-receipts.service';
import { CreateIntakeReceiptDto } from './dto/create-intake-receipt.dto';

@Controller('intake-receipts')
export class IntakeReceiptsController {
  constructor(private readonly service: IntakeReceiptsService) {}
  @Get() findAll() { return this.service.findAll(); }
  @Get('stats') getStats() { return this.service.getStats(); }
  @Get('farmer/:farmerId') findByFarmer(@Param('farmerId') id: string) { return this.service.findByFarmer(id); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
  @Post() create(@Body() dto: CreateIntakeReceiptDto) { return this.service.create(dto); }
}
