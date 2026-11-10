import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';

@Injectable()
export class IntakeReceiptsService {
  constructor(@InjectRepository(IntakeReceipt) private readonly repo: Repository<IntakeReceipt>) {}

  async findAll() {
    return this.repo.query(`
      SELECT ir.*, f.full_name as farmer_name, f.phone as farmer_phone, w.warehouse_name as warehouse_name
      FROM intake_receipts ir
      LEFT JOIN farmers f ON ir.farmer_id = f.id::text
      LEFT JOIN warehouses w ON ir.warehouse_id = w.id::text
      ORDER BY ir.created_at DESC
    `);
  }

  async findByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT * FROM intake_receipts WHERE farmer_id = $1 ORDER BY created_at DESC`,
      [farmerId]
    );
  }

  async findById(id: string) {
    const result = await this.repo.query(`SELECT * FROM intake_receipts WHERE id = $1`, [id]);
    return result[0] || null;
  }

  async findOne(id: string) {
    return this.findById(id);
  }

  async findByReceiptNumber(receiptNumber: string) {
    const result = await this.repo.query(
      `SELECT ir.*, f.full_name as farmer_name, f.phone as farmer_phone
       FROM intake_receipts ir
       LEFT JOIN farmers f ON ir.farmer_id = f.id::text
       WHERE ir.receipt_number = $1`,
      [receiptNumber]
    );
    return result[0] || null;
  }

    async create(dto: any) {
    const clientRef = dto.clientRef ? String(dto.clientRef).slice(0, 100) : null;

    // The same receipt sent twice (a retry after a weak connection): return the saved one
    if (clientRef) {
      const existing = await this.repo.query(
        `SELECT * FROM intake_receipts WHERE client_ref = $1 LIMIT 1`,
        [clientRef],
      );
      if (existing.length) return existing[0];
    }

    const receiptNumber = 'AGR-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const weight = Number(dto.netWeightKg);
    const price = Number(dto.pricePerKg);
    const totalValue = weight && price ? weight * price : null;

    try {
      const result = await this.repo.query(
        `INSERT INTO intake_receipts
         (receipt_number, farmer_id, crop_type, variety, net_weight_kg, price_per_kg, total_value,
          warehouse_id, crop_images, quality_grade, moisture_level, notes, created_by, client_ref)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *`,
        [
          receiptNumber,
          dto.farmerId,
          dto.cropType,
          dto.variety || null,
          weight || null,
          price || null,
          totalValue,
          dto.warehouseId || null,
          dto.cropImages ? JSON.stringify(dto.cropImages) : null,
          dto.qualityGrade || null,
          dto.moistureLevel ? String(dto.moistureLevel) : null,
          dto.notes || null,
          dto.createdBy || null,
          clientRef,
        ],
      );
      return result[0];
    } catch (e: any) {
      // Two identical requests arrived at once: the database refused the second, so return the first
      const code = e?.code || e?.driverError?.code;
      if (clientRef && code === '23505') {
        const again = await this.repo.query(
          `SELECT * FROM intake_receipts WHERE client_ref = $1 LIMIT 1`,
          [clientRef],
        );
        if (again.length) return again[0];
      }
      throw e;
    }
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT
        COUNT(*) as total_receipts,
        COALESCE(SUM(net_weight_kg), 0) as total_kg,
        COALESCE(SUM(total_value), 0) as total_value,
        COUNT(DISTINCT farmer_id) as unique_farmers
      FROM intake_receipts
    `);
    return result[0];
  }
}
