import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InputFinancing } from './entities/input-financing.entity';

@Injectable()
export class InputFinancingService {
  constructor(@InjectRepository(InputFinancing) private readonly repo: Repository<InputFinancing>) {}

  async findAll() {
    return this.repo.query(`
      SELECT fin.*, f.full_name as farmer_name, f.phone as phone_number
      FROM input_financing fin
      LEFT JOIN farmers f ON fin.farmer_id = f.id
      ORDER BY fin.created_at DESC
    `);
  }

  async findByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT * FROM input_financing WHERE farmer_id = $1 ORDER BY created_at DESC`,
      [farmerId]
    );
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT
        COALESCE(SUM(cost_price), 0) as total_invested,
        COALESCE(SUM(total_repayment), 0) as total_expected,
        COALESCE(SUM(amount_repaid), 0) as total_repaid,
        COALESCE(SUM(balance_remaining), 0) as total_outstanding,
        COUNT(*) as total_loans,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_loans,
        COUNT(CASE WHEN status = 'repaid' THEN 1 END) as repaid_loans,
        COUNT(CASE WHEN status = 'defaulted' THEN 1 END) as defaulted_loans
      FROM input_financing
    `);
    return result[0];
  }

  async create(dto: any) {
    const markupPercent = Number(dto.markupPercent || 15);
    const markup = Number(dto.costPrice) * (markupPercent / 100);
    const totalRepayment = Number(dto.costPrice) + markup;

    const result = await this.repo.query(
      `INSERT INTO input_financing
         (farmer_id, input_type, input_name, quantity, unit, cost_price, markup_percent,
          total_repayment, amount_repaid, balance_remaining, receipt_id, notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0, $8, $9, $10, 'active') RETURNING *`,
      [
        dto.farmerId,
        dto.inputType,
        dto.inputName,
        dto.quantity || null,
        dto.unit || null,
        dto.costPrice,
        markupPercent,
        totalRepayment,
        dto.receiptId || null,
        dto.notes || null,
      ]
    );
    return result[0];
  }

  async recordRepayment(id: string, amount: number) {
    const loan = await this.repo.query(`SELECT * FROM input_financing WHERE id = $1`, [id]);
    if (!loan[0]) throw new Error('Loan not found');

    const newRepaid = Number(loan[0].amount_repaid || 0) + Number(amount);
    const newBalance = Math.max(Number(loan[0].total_repayment || 0) - newRepaid, 0);
    const isRepaid = newBalance <= 0;
    const status = isRepaid ? 'repaid' : 'active';

    await this.repo.query(
      `UPDATE input_financing
         SET amount_repaid = $1,
             balance_remaining = $2,
             status = $3,
             repaid_at = CASE WHEN $4::boolean THEN NOW() ELSE repaid_at END
       WHERE id = $5`,
      [newRepaid, newBalance, status, isRepaid, id]
    );

    return { success: true, newBalance, status };
  }
}
