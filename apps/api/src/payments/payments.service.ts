import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { Farmer } from '../farmers/entities/farmer.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { SmsService } from '../sms/sms.service';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private readonly repo: Repository<Payment>,
    @InjectRepository(Farmer) private readonly farmerRepo: Repository<Farmer>,
    private readonly smsService: SmsService,
  ) {}

  async findAll() {
    return this.repo.query(`SELECT * FROM payments ORDER BY created_at DESC`);
  }

  async findByFarmer(farmerId: string) {
    return this.repo.query(`SELECT * FROM payments WHERE farmer_id = $1 ORDER BY created_at DESC`, [farmerId]);
  }

  async findByReceipt(receiptId: string) {
    return this.repo.query(`SELECT * FROM payments WHERE receipt_id = $1 ORDER BY created_at DESC`, [receiptId]);
  }

  async getTotalPaidByFarmer(farmerId: string) {
    const result = await this.repo.query(
      `SELECT COALESCE(SUM(amount_paid), 0) as total FROM payments WHERE farmer_id = $1`,
      [farmerId]
    );
    return result[0].total;
  }

  async create(dto: CreatePaymentDto) {
    const result = await this.repo.query(
      `INSERT INTO payments (farmer_id, receipt_id, amount_paid, payment_method, processed_by, notes) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        dto.farmerId,
        dto.receiptId || null,
        dto.amountPaid,
        dto.paymentMethod || 'Cash',
        dto.processedBy || null,
        dto.notes || null
      ]
    );
    const saved = result[0];

    // Send SMS notification
    try {
      const farmer = await this.farmerRepo.findOne({ where: { id: dto.farmerId } as any });
      if (farmer && farmer.phoneNumber) {
        const totalPaid = await this.getTotalPaidByFarmer(dto.farmerId);
        const smsMessage = `AgriVault: You received Le ${dto.amountPaid.toLocaleString()} via ${dto.paymentMethod || 'Cash'}. Total paid: Le ${Number(totalPaid).toLocaleString()}. Thank you!`;
        this.smsService.sendSms(dto.farmerId, farmer.phoneNumber, smsMessage).catch(() => {});
      }
    } catch (e) { /* ignore SMS errors */ }

    return saved;
  }
}
