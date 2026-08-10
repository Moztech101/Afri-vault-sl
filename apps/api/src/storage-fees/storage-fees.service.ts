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
    const ratePerKgPerMonth = 100; // Le 100 per kg per month
    const totalFee = Number(netWeightKg) * ratePerKgPerMonth * monthsStored;

    const result = await this.repo.query(
      `INSERT INTO storage_fees (receipt_id, farmer_id, net_weight_kg, rate_per_kg_per_month, months_stored, total_fee, status) 
       VALUES ($1, $2, $3, $4, $5, $6, 'pending') RETURNING *`,
      [receiptId, farmerId, netWeightKg, ratePerKgPerMonth, monthsStored, totalFee]
    );
    return result[0];
  }

  async markAsPaid(receiptId: string) {
    await this.repo.query(
      `UPDATE storage_fees SET status = 'paid', updated_at = NOW() WHERE receipt_id = $1`,
      [receiptId]
    );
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
