import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { Farmer } from '../farmers/entities/farmer.entity';
import { CreateIntakeReceiptDto } from './dto/create-intake-receipt.dto';
import { SmsService } from '../sms/sms.service';
import { StorageFeesService } from '../storage-fees/storage-fees.service';

@Injectable()
export class IntakeReceiptsService {
  constructor(
    @InjectRepository(IntakeReceipt) private readonly repo: Repository<IntakeReceipt>,
    @InjectRepository(Farmer) private readonly farmerRepo: Repository<Farmer>,
    private readonly smsService: SmsService,
    private readonly storageFeesService: StorageFeesService,
  ) {}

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

  async findByReceiptNumber(receiptNumber: string) {
    return this.repo.findOne({ where: { receiptNumber } as any });
  }

  async create(dto: CreateIntakeReceiptDto) {
    const netWeight = dto.grossWeightKg - (dto.tareWeightKg || 0);
    const grossValue = netWeight * dto.pricePerKg;
    const advance = dto.advanceAmount || 0;
    const receiptNumber = 'AGR-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    
    const receipt = this.repo.create({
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
      balanceAmount: grossValue - advance,
      receiptNumber: receiptNumber,
      qualityNotes: dto.qualityNotes || null,
    } as any);
    const savedResult = await this.repo.save(receipt);
    const saved = Array.isArray(savedResult) ? savedResult[0] : savedResult;

    // Calculate storage fee
    try {
      await this.storageFeesService.calculateAndCreate(
        saved.id,
        dto.farmerId,
        netWeight,
        1
      );
    } catch (e) { /* ignore storage fee errors */ }

    // Send SMS to farmer
    try {
      const farmer = await this.farmerRepo.findOne({ where: { id: dto.farmerId } as any });
      if (farmer && farmer.phoneNumber) {
        const smsMessage = `AgriVault: Your ${dto.cropType} (${dto.variety || 'Local'}) has been received. Net: ${netWeight}kg. Value: Le ${grossValue.toLocaleString()}. Receipt: ${receiptNumber}. Balance: Le ${(grossValue - advance).toLocaleString()}.`;
        this.smsService.sendSms(dto.farmerId, farmer.phoneNumber, smsMessage).catch(() => {});
      }
    } catch (e) { /* ignore SMS errors */ }

    return saved;
  }

  async getStats() {
    const result = await this.repo.query(`SELECT COUNT(*) as total_receipts, COALESCE(SUM(net_weight_kg),0) as total_stock_kg, COALESCE(SUM(gross_value),0) as total_value, COALESCE(SUM(advance_amount),0) as total_paid, COALESCE(SUM(balance_amount),0) as total_balance FROM intake_receipts`);
    return result[0];
  }
}
