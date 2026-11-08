import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StorageFee } from './entities/storage-fee.entity';

@Injectable()
export class StorageFeesService {
  constructor(@InjectRepository(StorageFee) private readonly repo: Repository<StorageFee>) {}

  async findAll() {
    return this.repo.query(`SELECT * FROM storage_fees ORDER BY created_at DESC`);
  }

  async findByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT * FROM storage_fees WHERE farmer_id = $1 ORDER BY created_at DESC`,
      [farmerId]
    );
  }

  async findByReceipt(receiptId: string) {
    return this.repo.query(
      `SELECT * FROM storage_fees WHERE receipt_id = $1`,
      [receiptId]
    );
  }

  async getTotalPendingByFarmer(farmerId: string) {
    const result = await this.repo.query(
      `SELECT COALESCE(SUM(total_fee), 0) as total FROM storage_fees WHERE farmer_id = $1 AND status = 'pending'`,
      [farmerId]
    );
    return result[0].total;
  }

  async calculateAndCreate(receiptId: string, farmerId: string, netWeightKg: number, monthsStored: number = 1) {
    const feePerKgPerMonth = 100;
    const totalFee = Number(netWeightKg) * feePerKgPerMonth * monthsStored;

    const result = await this.repo.query(
      `INSERT INTO storage_fees
         (receipt_id, farmer_id, net_weight_kg, fee_per_kg_per_month, months_stored, total_fee, amount_paid, balance_due, status)
       VALUES ($1, $2, $3, $4, $5, $6, 0, $6, 'pending') RETURNING *`,
      [receiptId, farmerId, netWeightKg, feePerKgPerMonth, monthsStored, totalFee]
    );
    return result[0];
  }

  async markAsPaid(receiptId: string) {
    await this.repo.query(
      `UPDATE storage_fees
         SET status = 'paid', amount_paid = total_fee, balance_due = 0
       WHERE receipt_id = $1`,
      [receiptId]
    );
    return { success: true };
  }

  async recalculateFees() {
    // Pending fees older than 30 days may need more months added
    const pendingFees = await this.repo.query(
      `SELECT * FROM storage_fees WHERE status = 'pending' AND created_at < NOW() - INTERVAL '30 days'`
    );

    let updatedCount = 0;
    for (const fee of pendingFees) {
      const monthsSinceCreated = Math.floor(
        (Date.now() - new Date(fee.created_at).getTime()) / (1000 * 60 * 60 * 24 * 30)
      );
      const newMonthsStored = Math.max(monthsSinceCreated, 1);

      if (newMonthsStored > Number(fee.months_stored || 0)) {
        const rate = Number(fee.fee_per_kg_per_month || 100);
        const newTotalFee = Number(fee.net_weight_kg || 0) * rate * newMonthsStored;
        const newBalance = newTotalFee - Number(fee.amount_paid || 0);
        await this.repo.query(
          `UPDATE storage_fees
             SET months_stored = $1, total_fee = $2, balance_due = $3
           WHERE id = $4`,
          [newMonthsStored, newTotalFee, newBalance, fee.id]
        );
        updatedCount++;
      }
    }

    return { recalculated: updatedCount, message: `${updatedCount} fees updated` };
  }

  async getStats() {
    const result = await this.repo.query(
      `SELECT
        COALESCE(SUM(total_fee), 0) as total_fees,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN total_fee ELSE 0 END), 0) as pending_fees,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total_fee ELSE 0 END), 0) as paid_fees,
        COUNT(*) as total_receipts
      FROM storage_fees`
    );
    return result[0];
  }
}
