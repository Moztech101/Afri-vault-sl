import { Controller, Get, Post, Body, Param, Headers } from '@nestjs/common';
import { AgentsService } from './agents.service';

@Controller('agents')
export class AgentsController {
  constructor(private readonly service: AgentsService) {}

  // Public: agent sign-in
  @Post('login')
  login(@Body() body: { phone: string; pin: string }) {
    return this.service.login(body.phone, body.pin);
  }

  // Public: agents who agreed to be listed (no PINs)
  @Get('public')
  publicList() {
    return this.service.publicList();
  }

  // Owner only from here
  @Get()
  async list(@Headers('x-admin-id') adminId?: string) {
    await this.service.requireOwner(adminId);
    return this.service.list();
  }

  @Post()
  async create(@Body() dto: any, @Headers('x-admin-id') adminId?: string) {
    await this.service.requireOwner(adminId);
    return this.service.create(dto);
  }

  @Post(':id/reset-pin')
  async resetPin(@Param('id') id: string, @Headers('x-admin-id') adminId?: string) {
    await this.service.requireOwner(adminId);
    return this.service.resetPin(id);
  }

  @Post(':id/status')
  async setStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
    @Headers('x-admin-id') adminId?: string,
  ) {
    await this.service.requireOwner(adminId);
    return this.service.setStatus(id, body.status);
  }
}
