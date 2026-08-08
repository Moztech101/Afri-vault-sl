
import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { WarehousesService } from './warehouses.service';

@Controller('warehouses')
export class WarehousesController {
  constructor(private readonly service: WarehousesService) {}
  @Get() findAll() { return this.service.findAll(); }
  @Get('seed') seed() { return this.service.seedWarehouses(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
  @Post() create(@Body() data: any) { return this.service.create(data); }
}
