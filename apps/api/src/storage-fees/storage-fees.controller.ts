import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { StorageFeesService } from './storage-fees.service';

@Controller('storage-fees')
export class StorageFeesController {
  constructor(private readonly service: StorageFeesService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('farmer/:farmerId')
  findByFarmer(@Param('farmerId') id: string) {
    return this.service.findByFarmer(id);
  }

  @Get('receipt/:receiptId')
  findByReceipt(@Param('receiptId') id: string) {
    return this.service.findByReceipt(id);
  }

  @Get('farmer/:farmerId/pending')
  async getPending(@Param('farmerId') id: string) {
    const total = await this.service.getTotalPendingByFarmer(id);
    return { farmerId: id, pendingFees: total };
  }

  @Get('stats')
  getStats() {
    return this.service.getStats();
  }

  @Post('calculate')
  async calculate(@Body() dto: { receiptId: string; farmerId: string; netWeightKg: number; monthsStored?: number }) {
    return this.service.calculateAndCreate(dto.receiptId, dto.farmerId, dto.netWeightKg, dto.monthsStored || 1);
  }

  @Post('pay/:receiptId')
  async markPaid(@Param('receiptId') id: string) {
    await this.service.markAsPaid(id);
    return { success: true, message: 'Storage fee marked as paid' };
  }

  @Post('recalculate')
  async recalculate() {
    return this.service.recalculateFees();
  }
}
