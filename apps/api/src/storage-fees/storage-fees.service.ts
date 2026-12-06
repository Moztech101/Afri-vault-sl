import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StorageFee } from './entities/storage-fee.entity';
import { feeRate } from './fee-rate';

@Injectable()
export class StorageFeesService {
  constructor(@InjectRepository(StorageFee) private readonly repo: Repository<StorageFee>) {}

  // Fees come with the farmer, receipt and warehouse names already attached
  async findAll() {
    return this.repo.query(`
      SELECT sf.*, f.full_name AS farmer_name, ir.receipt_number, ir.crop_type AS receipt_crop,
             ir.warehouse_id AS warehouse_id, w.warehouse_name AS warehouse_name
      FROM storage_fees sf
      LEFT JOIN intake_receipts ir ON ir.id::text = sf.receipt_id::text
      LEFT JOIN farmers f ON f.id::text = sf.farmer_id::text
      LEFT JOIN warehouses w ON w.id::text = ir.warehouse_id::text
      ORDER BY sf.created_at DESC
    `);
  }

  async findByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT * FROM storage_fees WHERE farmer_id::text = $1 ORDER BY created_at DESC`,
      [farmerId],
    );
  }

  async findByReceipt(receiptId: string) {
    return this.repo.query(`SELECT * FROM storage_fees WHERE receipt_id::text = $1`, [receiptId]);
  }

  async getTotalPendingByFarmer(farmerId: string) {
    const result = await this.repo.query(
      `SELECT COALESCE(SUM(total_fee), 0) as total FROM storage_fees WHERE farmer_id::text = $1 AND status = 'pending'`,
      [farmerId],
    );
    return result[0].total;
  }

  async calculateAndCreate(receiptId: string, farmerId: string, netWeightKg: number, monthsStored: number = 1) {
    const have = await this.repo.query(`SELECT * FROM storage_fees WHERE receipt_id::text = $1 LIMIT 1`, [receiptId]);
    if (have.length) return have[0];
    const rate = feeRate();
    const totalFee = Number(netWeightKg) * rate * monthsStored;
    const result = await this.repo.query(
      `INSERT INTO storage_fees
         (receipt_id, farmer_id, net_weight_kg, fee_per_kg_per_month, months_stored, total_fee, amount_paid, balance_due, status)
       VALUES ($1, $2, $3, $4, $5, $6, 0, $6, 'pending') RETURNING *`,
      [receiptId, farmerId, netWeightKg, rate, monthsStored, totalFee],
    );
    return result[0];
  }

  async markAsPaid(receiptId: string) {
    await this.repo.query(
      `UPDATE storage_fees
         SET status = 'paid', amount_paid = total_fee, balance_due = 0
       WHERE receipt_id::text = $1`,
      [receiptId],
    );
    return { success: true };
  }

  // Receipts that somehow have no fee yet (older receipts) get one
  private async createMissing() {
    const missing = await this.repo.query(`
      SELECT ir.id, ir.farmer_id, ir.net_weight_kg, ir.created_at
      FROM intake_receipts ir
      WHERE NOT EXISTS (SELECT 1 FROM storage_fees sf WHERE sf.receipt_id::text = ir.id::text)
    `);
    let created = 0;
    for (const r of missing) {
      const months = Math.max(1, Math.ceil((Date.now() - new Date(r.created_at).getTime()) / (1000 * 60 * 60 * 24 * 30)));
      await this.calculateAndCreate(String(r.id), String(r.farmer_id), Number(r.net_weight_kg) || 0, months);
      created++;
    }
    return created;
  }

  async recalculateFees() {
    const created = await this.createMissing();

    // Pending fees older than 30 days may need more months added
    const pendingFees = await this.repo.query(
      `SELECT * FROM storage_fees WHERE status = 'pending' AND created_at < NOW() - INTERVAL '30 days'`,
    );

    let updatedCount = 0;
    for (const fee of pendingFees) {
      const monthsSinceCreated = Math.floor((Date.now() - new Date(fee.created_at).getTime()) / (1000 * 60 * 60 * 24 * 30));
      const newMonthsStored = Math.max(monthsSinceCreated, 1);
      // A rate of 10 or more is the old leone rate (100): switch it to the NLe rate
      const stored = Number(fee.fee_per_kg_per_month || 0);
      const rate = stored > 0 && stored < 10 ? stored : feeRate();

      if (newMonthsStored > Number(fee.months_stored || 0) || rate !== stored) {
        const newTotalFee = Number(fee.net_weight_kg || 0) * rate * newMonthsStored;
        const newBalance = newTotalFee - Number(fee.amount_paid || 0);
        await this.repo.query(
          `UPDATE storage_fees
             SET months_stored = $1, total_fee = $2, balance_due = $3, fee_per_kg_per_month = $4
           WHERE id = $5`,
          [newMonthsStored, newTotalFee, newBalance, rate, fee.id],
        );
        updatedCount++;
      }
    }

    return {
      created,
      recalculated: updatedCount,
      message: `${created} new fee(s) created, ${updatedCount} fee(s) updated`,
    };
  }

  async getStats() {
    const result = await this.repo.query(
      `SELECT
        COALESCE(SUM(total_fee), 0) as total_fees,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN total_fee ELSE 0 END), 0) as pending_fees,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total_fee ELSE 0 END), 0) as paid_fees,
        COUNT(*) as total_receipts
      FROM storage_fees`,
    );
    return result[0];
  }
}
