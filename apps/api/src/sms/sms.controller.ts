import { Controller, Get, Param } from '@nestjs/common';
import { SmsService } from './sms.service';

@Controller('sms')
export class SmsController {
  constructor(private readonly smsService: SmsService) {}

  @Get('logs')
  getAllLogs() {
    return this.smsService.getAllLogs();
  }

  @Get('logs/farmer/:farmerId')
  getLogsByFarmer(@Param('farmerId') id: string) {
    return this.smsService.getLogsByFarmer(id);
  }
}
