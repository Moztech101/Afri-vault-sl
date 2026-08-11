import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InputFinancing } from './entities/input-financing.entity';

@Injectable()
export class InputFinancingService {
  constructor(@InjectRepository(InputFinancing) private readonly repo: Repository<InputFinancing>) {}

  async findAll() {
    return this.repo.query(`
      SELECT if.*, f.first_name || ' ' || f.last_name as farmer_name, f.phone_number
      FROM input_financing if
      LEFT JOIN farmers f ON if.farmer_id = f.id
      ORDER BY if.created_at DESC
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
    const markup = Number(dto.costPrice) * (Number(dto.markupPercent || 15) / 100);
    const totalRepayment = Number(dto.costPrice) + markup;
    
    const result = await this.repo.query(
      `INSERT INTO input_financing (farmer_id, input_type, input_name, quantity, unit, cost_price, markup_percent, total_repayment, balance_remaining, receipt_id, notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9, $10, 'active') RETURNING *`,
      [dto.farmerId, dto.inputType, dto.inputName, dto.quantity, dto.unit, dto.costPrice, dto.markupPercent || 15, totalRepayment, dto.receiptId, dto.notes]
    );
    return result[0];
  }

  async recordRepayment(id: string, amount: number) {
    const loan = await this.repo.query(`SELECT * FROM input_financing WHERE id = $1`, [id]);
    if (!loan[0]) throw new Error('Loan not found');

    const newRepaid = Number(loan[0].amount_repaid) + Number(amount);
    const newBalance = Number(loan[0].total_repayment) - newRepaid;
    const status = newBalance <= 0 ? 'repaid' : 'active';

    await this.repo.query(
      `UPDATE input_financing 
       SET amount_repaid = $1, balance_remaining = $2, status = $3, repaid_at = CASE WHEN $3 = 'repaid' THEN NOW() ELSE repaid_at END
       WHERE id = $4`,
      [newRepaid, Math.max(newBalance, 0), status, id]
    );

    return { success: true, newBalance: Math.max(newBalance, 0), status };
  }
}
