import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { LeadsService } from './leads.service';

@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  // Public form
  @Post()
  create(@Body() body: any) {
    return this.leads.create(body);
  }

  // Admin
  @Get()
  list(@Headers('x-admin-id') adminId: string) {
    return this.leads.list(adminId);
  }

  @Post(':id')
  update(@Headers('x-admin-id') adminId: string, @Param('id') id: string, @Body() body: any) {
    return this.leads.update(adminId, id, body);
  }
}
