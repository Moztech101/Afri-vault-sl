import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { Farmer } from '../farmers/entities/farmer.entity';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly repo: Repository<Payment>,
    @InjectRepository(Farmer)
    private readonly farmerRepo: Repository<Farmer>,
  ) {}

  async findAll() {
    return this.repo.query(`
      SELECT p.*, f.full_name AS farmer_name, r.receipt_number AS receipt_number
      FROM payments p
      LEFT JOIN farmers f ON p.farmer_id::text = f.id::text
      LEFT JOIN intake_receipts r ON p.receipt_id::text = r.id::text
      ORDER BY p.created_at DESC
    `);
  }

  async findByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT * FROM payments WHERE farmer_id::text = $1 ORDER BY created_at DESC`,
      [farmerId],
    );
  }

  async findByReceipt(receiptId: string) {
    return this.repo.query(
      `SELECT * FROM payments WHERE receipt_id::text = $1 ORDER BY created_at DESC`,
      [receiptId],
    );
  }

  async getTotalPaidByFarmer(farmerId: string) {
    const result = await this.repo.query(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE farmer_id::text = $1`,
      [farmerId],
    );
    return result[0];
  }

  async create(dto: any) {
    const farmerId = String(dto?.farmerId ?? dto?.farmer_id ?? '').trim();
    // Accept the amount under any of the names the forms use
    const amount = Number(dto?.amount ?? dto?.amountPaid ?? dto?.amount_paid);
    const receiptId = dto?.receiptId ?? dto?.receipt_id ?? null;
    const method = String(dto?.paymentMethod ?? dto?.payment_method ?? 'Cash').trim() || 'Cash';
    const processedBy = String(dto?.processedBy ?? dto?.processed_by ?? '').trim() || null;
    const notes = String(dto?.notes ?? '').trim() || null;

    if (!farmerId) throw new BadRequestException('Please choose a farmer');
    if (!isFinite(amount) || amount <= 0) throw new BadRequestException('Enter an amount greater than zero');

    const farmerRows = await this.farmerRepo.query(
      `SELECT phone, full_name FROM farmers WHERE id::text = $1`,
      [farmerId],
    );
    const farmer = farmerRows[0];
    if (!farmer) throw new BadRequestException('Farmer not found');

    const result = await this.repo.query(
      `INSERT INTO payments (farmer_id, receipt_id, amount, payment_method, notes, status, processed_by)
       VALUES ($1, $2, $3, $4, $5, 'completed', $6) RETURNING *`,
      [farmerId, receiptId || null, amount, method, notes, processedBy],
    );

    // SMS is not connected yet. This only logs.
    if (farmer.phone) {
      console.log(`Would send SMS to ${farmer.phone}: Payment of Le ${amount} received`);
    }

    return { ...result[0], farmer_name: farmer.full_name };
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT
        COALESCE(SUM(amount), 0) AS total_payments,
        COUNT(*) AS total_transactions
      FROM payments
    `);
    return result[0];
  }
}
