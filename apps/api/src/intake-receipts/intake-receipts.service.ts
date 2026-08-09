import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { CreateIntakeReceiptDto } from './dto/create-intake-receipt.dto';

@Injectable()
export class IntakeReceiptsService {
  constructor(@InjectRepository(IntakeReceipt) private readonly repo: Repository<IntakeReceipt>) {}

  async findAll() {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async findByFarmer(farmerId: string) {
    return this.repo.find({ where: { farmerId } as any, order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const r = await this.repo.findOne({ where: { id } as any });
    if (!r) throw new NotFoundException('Receipt not found');
    return r;
  }

  async create(dto: CreateIntakeReceiptDto) {
    const netWeight = dto.grossWeightKg - (dto.tareWeightKg || 0);
    const grossValue = netWeight * dto.pricePerKg;
    const advance = dto.advanceAmount || 0;
    const receiptNumber = 'AGR-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=https://afri-vault-sl-portal.vercel.app/verify/${receiptNumber}`;
    const receipt = this.repo.create({
      farmerId: dto.farmerId, warehouseId: dto.warehouseId, cropType: dto.cropType,
      variety: dto.variety || null, grade: dto.grade || null, bagsCount: dto.bagsCount,
      grossWeightKg: dto.grossWeightKg, tareWeightKg: dto.tareWeightKg || 0,
      netWeightKg: netWeight, moistureContent: dto.moistureContent || null,
      pricePerKg: dto.pricePerKg, grossValue: grossValue,
      advanceAmount: advance, balanceAmount: grossValue - advance,
      receiptNumber: receiptNumber, qrCodeUrl: qrCodeUrl, qualityNotes: dto.qualityNotes || null,
    } as any);
    return this.repo.save(receipt);
  }

  async getStats() {
    const result = await this.repo.query(`SELECT COUNT(*) as total_receipts, COALESCE(SUM(net_weight_kg),0) as total_stock_kg, COALESCE(SUM(gross_value),0) as total_value, COALESCE(SUM(advance_amount),0) as total_paid, COALESCE(SUM(balance_amount),0) as total_balance FROM intake_receipts`);
    return result[0];
  }
  async findByReceiptNumber(receiptNumber: string) {
    return this.repo.findOne({ where: { receiptNumber } as any });
  }
}
