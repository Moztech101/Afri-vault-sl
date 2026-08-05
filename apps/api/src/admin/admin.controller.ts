import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { AdminService } from './admin.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('receipts')
  getAllReceipts() {
    return this.adminService.getAllReceipts();
  }

  @Post('receipts/:id/approve')
  approveReceipt(@Param('id') id: string) {
    return this.adminService.approveReceipt(id);
  }

  @Post('receipts/:id/reject')
  rejectReceipt(@Param('id') id: string, @Body() data: any) {
    return this.adminService.rejectReceipt(id, data.reason);
  }

  @Post('warehouses')
  createWarehouse(@Body() data: any) {
    return this.adminService.createWarehouse(data);
  }
}
