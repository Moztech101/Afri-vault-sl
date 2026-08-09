import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(@InjectRepository(Payment) private readonly repo: Repository<Payment>) {}

  async findAll() {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async findByFarmer(farmerId: string) {
    return this.repo.find({ where: { farmerId } as any, order: { createdAt: 'DESC' } });
  }

  async findByReceipt(receiptId: string) {
    return this.repo.find({ where: { receiptId } as any, order: { createdAt: 'DESC' } });
  }

  async getTotalPaidByFarmer(farmerId: string) {
    const result = await this.repo.query(
      `SELECT COALESCE(SUM(amount_paid), 0) as total FROM payments WHERE farmer_id = $1`,
      [farmerId]
    );
    return result[0].total;
  }

  async create(dto: CreatePaymentDto) {
    const payment = this.repo.create({
      farmerId: dto.farmerId,
      receiptId: dto.receiptId || null,
      amountPaid: dto.amountPaid,
      paymentMethod: dto.paymentMethod || 'Cash',
      processedBy: dto.processedBy || null,
      notes: dto.notes || null,
    } as any);
    return this.repo.save(payment);
  }
}
