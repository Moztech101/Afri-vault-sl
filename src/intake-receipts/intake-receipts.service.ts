import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { CreateIntakeReceiptDto } from './dto/create-intake-receipt.dto';

@Injectable()
export class IntakeReceiptsService {
  constructor(
    @InjectRepository(IntakeReceipt)
    private readonly receiptRepository: Repository<IntakeReceipt>,
  ) {}

  async findAll() {
    return this.receiptRepository.find({
      relations: ['farmer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByFarmer(farmerId: string) {
    return this.receiptRepository.find({
      where: { farmerId } as any,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const receipt = await this.receiptRepository.findOne({
      where: { id } as any,
      relations: ['farmer'],
    });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }

  async create(dto: CreateIntakeReceiptDto) {
    const netWeight = dto.grossWeightKg - (dto.tareWeightKg || 0);
    const grossValue = netWeight * dto.pricePerKg;
    const advance = dto.advanceAmount || 0;
    const balance = grossValue - advance;

    const receiptNumber = `AGR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const receipt = this.receiptRepository.create({
      farmerId: dto.farmerId,
      warehouseId: dto.warehouseId,
      cropType: dto.cropType,
      variety: dto.variety || null,
      grade: dto.grade || null,
      bagsCount: dto.bagsCount,
      grossWeightKg: dto.grossWeightKg,
      tareWeightKg: dto.tareWeightKg || 0,
      netWeightKg: netWeight,
      moistureContent: dto.moistureContent || null,
      pricePerKg: dto.pricePerKg,
      grossValue: grossValue,
      advanceAmount: advance,
      balanceAmount: balance,
      receiptNumber: receiptNumber,
      qualityNotes: dto.qualityNotes || null,
    } as any);

    return this.receiptRepository.save(receipt);
  }

  async getStats() {
    const result = await this.receiptRepository.query(`
      SELECT
        COUNT(*) as total_receipts,
        COALESCE(SUM(net_weight_kg), 0) as total_stock_kg,
        COALESCE(SUM(gross_value), 0) as total_value,
        COALESCE(SUM(advance_amount), 0) as total_paid,
        COALESCE(SUM(balance_amount), 0) as total_balance
      FROM intake_receipts
    `);
    return result[0];
  }
}
