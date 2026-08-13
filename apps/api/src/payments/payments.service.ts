import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository('Payment') private readonly repo: Repository<any>,
    @InjectRepository('Farmer') private readonly farmerRepo: Repository<any>,
  ) {}

  async findAll() {
    return this.repo.query(`
      SELECT p.*, f.full_name as farmer_name
      FROM payments p
      LEFT JOIN farmers f ON p.farmer_id = f.id
      ORDER BY p.created_at DESC
    `);
  }

  async findByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT * FROM payments WHERE farmer_id = $1 ORDER BY created_at DESC`,
      [farmerId]
    );
  }

  async create(dto: any) {
    const result = await this.repo.query(
      `INSERT INTO payments (farmer_id, receipt_id, amount, payment_method, notes, status)
       VALUES ($1, $2, $3, $4, $5, 'completed') RETURNING *`,
      [dto.farmerId, dto.receiptId || null, dto.amount, dto.paymentMethod || 'cash', dto.notes || null]
    );
    
    // Send SMS notification if farmer has phone
    const farmerResult = await this.farmerRepo.query(
      `SELECT phone, full_name FROM farmers WHERE id = $1`,
      [dto.farmerId]
    );
    const farmer = farmerResult[0];
    if (farmer && farmer.phone) {
      // SMS logic here - use farmer.phone (NOT farmer.phoneNumber)
      console.log(`Would send SMS to ${farmer.phone}: Payment of Le ${dto.amount} received`);
    }
    
    return result[0];
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT 
        COALESCE(SUM(amount), 0) as total_payments,
        COUNT(*) as total_transactions
      FROM payments
    `);
    return result[0];
  }
}
