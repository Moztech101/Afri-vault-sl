import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { SmsService } from './sms.service';

@Controller('sms')
export class SmsController {
  constructor(private readonly smsService: SmsService) {}

  @Get()
  getAllLogs() {
    return this.smsService.getAllLogs();
  }

  // Alias: the admin page calls /sms/logs
  @Get('logs')
  getAllLogsAlias() {
    return this.smsService.getAllLogs();
  }

  @Get('farmer/:farmerId')
  getLogsByFarmer(@Param('farmerId') id: string) {
    return this.smsService.getLogsByFarmer(id);
  }

  @Post('send')
  sendSms(@Body() dto: { phone: string; message: string }) {
    return this.smsService.sendSms(dto.phone, dto.message);
  }

  @Post('send-to-farmer')
  sendToFarmer(@Body() dto: { farmerId: string; message: string }) {
    return this.smsService.sendToFarmer(dto.farmerId, dto.message);
  }

  @Post('log')
  createLog(@Body() dto: any) {
    return this.smsService.createLog(dto);
  }
}
