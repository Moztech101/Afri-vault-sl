import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { feeRate } from '../storage-fees/fee-rate';

@Injectable()
export class IntakeReceiptsService {
  constructor(@InjectRepository(IntakeReceipt) private readonly repo: Repository<IntakeReceipt>) {}

  private bagColumns = false;
  // Receipts can be priced per bag. These columns are added once, safely, if they are missing.
  private async ensureBagColumns() {
    if (this.bagColumns) return;
    await this.repo.query(`ALTER TABLE intake_receipts ADD COLUMN IF NOT EXISTS units numeric`);
    await this.repo.query(`ALTER TABLE intake_receipts ADD COLUMN IF NOT EXISTS unit_label varchar`);
    await this.repo.query(`ALTER TABLE intake_receipts ADD COLUMN IF NOT EXISTS unit_size numeric`);
    await this.repo.query(`ALTER TABLE intake_receipts ADD COLUMN IF NOT EXISTS price_per_unit numeric`);
    this.bagColumns = true;
  }

  async findAll() {
    return this.repo.query(`
      SELECT ir.*, f.full_name as farmer_name, f.phone as farmer_phone, w.warehouse_name as warehouse_name
      FROM intake_receipts ir
      LEFT JOIN farmers f ON ir.farmer_id::text = f.id::text
      LEFT JOIN warehouses w ON ir.warehouse_id::text = w.id::text
      ORDER BY ir.created_at DESC
    `);
  }

  // Receipts the company has not bought into stock yet (these are the ones Trading offers to buy)
  async findUnstocked() {
    await this.ensureBagColumns();
    return this.repo.query(`
      SELECT ir.id, ir.receipt_number, ir.crop_type, ir.variety, ir.net_weight_kg, ir.price_per_kg,
             ir.total_value, ir.warehouse_id, ir.created_at,
             ir.units, ir.unit_label, ir.unit_size, ir.price_per_unit,
             f.full_name AS farmer_name, f.phone AS farmer_phone, w.warehouse_name AS warehouse_name
      FROM intake_receipts ir
      LEFT JOIN farmers f ON ir.farmer_id::text = f.id::text
      LEFT JOIN warehouses w ON ir.warehouse_id::text = w.id::text
      WHERE NOT EXISTS (SELECT 1 FROM company_stock cs WHERE cs.receipt_id::text = ir.id::text)
      ORDER BY ir.created_at DESC
    `);
  }

  async findByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT r.*,
              CASE
                WHEN NOT EXISTS (SELECT 1 FROM company_stock cs WHERE cs.receipt_id::text = r.id::text AND cs.status <> 'cancelled') THEN 'in_warehouse'
                WHEN EXISTS (SELECT 1 FROM company_stock cs WHERE cs.receipt_id::text = r.id::text AND cs.status = 'in_stock' AND cs.listed = true) THEN 'listed'
                WHEN EXISTS (SELECT 1 FROM company_stock cs WHERE cs.receipt_id::text = r.id::text AND cs.status = 'in_stock') THEN 'bought'
                ELSE 'sold'
              END AS stage
       FROM intake_receipts r WHERE r.farmer_id::text = $1 ORDER BY r.created_at DESC`,
      [farmerId],
    );
  }

  async findById(id: string) {
    const result = await this.repo.query(`SELECT * FROM intake_receipts WHERE id::text = $1`, [id]);
    return result[0] || null;
  }

  async findOne(id: string) {
    return this.findById(id);
  }

  async findByReceiptNumber(receiptNumber: string) {
    const result = await this.repo.query(
      `SELECT ir.*, f.full_name as farmer_name, f.phone as farmer_phone
       FROM intake_receipts ir
       LEFT JOIN farmers f ON ir.farmer_id::text = f.id::text
       WHERE ir.receipt_number = $1`,
      [receiptNumber],
    );
    return result[0] || null;
  }

  // Every receipt gets its storage fee here, whoever created it (admin or agent)
  private async ensureStorageFee(receipt: any) {
    try {
      const have = await this.repo.query(`SELECT id FROM storage_fees WHERE receipt_id::text = $1 LIMIT 1`, [String(receipt.id)]);
      if (have.length) return;
      const weight = Number(receipt.net_weight_kg) || 0;
      const rate = feeRate();
      const total = weight * rate;
      await this.repo.query(
        `INSERT INTO storage_fees
           (receipt_id, farmer_id, net_weight_kg, fee_per_kg_per_month, months_stored, total_fee, amount_paid, balance_due, status)
         VALUES ($1, $2, $3, $4, 1, $5, 0, $5, 'pending')`,
        [String(receipt.id), receipt.farmer_id, weight, rate, total],
      );
    } catch (e) {
      // The receipt is already saved. A failed fee can be created later with "Recalculate Fees".
      console.error('Storage fee not created', e);
    }
  }

  async create(dto: any) {
    const clientRef = dto.clientRef ? String(dto.clientRef).slice(0, 100) : null;

    // The same receipt sent twice (a retry after a weak connection): return the saved one
    if (clientRef) {
      const existing = await this.repo.query(`SELECT * FROM intake_receipts WHERE client_ref = $1 LIMIT 1`, [clientRef]);
      if (existing.length) {
        await this.ensureStorageFee(existing[0]);
        return existing[0];
      }
    }

    // Accept the names used by the admin form and by the Agent app
    const farmerId = dto.farmerId ?? dto.farmer_id;
    const cropType = dto.cropType ?? dto.crop_type;
    const gross = Number(dto.grossWeightKg);
    const tare = Number(dto.tareWeightKg) || 0;
    // Priced per bag: the number of bags, the size of one bag and the price of one bag
    const units = Number(dto.units);
    const unitSize = Number(dto.unitSize ?? dto.unit_size);
    const pricePerUnit = Number(dto.pricePerUnit ?? dto.price_per_unit);
    const byBag = units > 0 && unitSize > 0 && pricePerUnit > 0;
    const weight = byBag ? units * unitSize : Number(dto.netWeightKg) || (gross > 0 ? gross - tare : 0);
    const price = byBag ? pricePerUnit / unitSize : Number(dto.pricePerKg ?? dto.price_per_kg);
    const grade = dto.qualityGrade ?? dto.grade ?? null;
    const moisture = dto.moistureLevel ?? dto.moistureContent ?? null;
    const notes = dto.notes ?? dto.qualityNotes ?? null;

    if (!farmerId) throw new BadRequestException('Choose a farmer');
    if (!cropType) throw new BadRequestException('Choose a crop');
    if (!(weight > 0)) throw new BadRequestException('Enter the net weight in kg');

    const farmer = await this.repo.query(`SELECT id FROM farmers WHERE id::text = $1 LIMIT 1`, [String(farmerId)]);
    if (!farmer.length) throw new BadRequestException('That farmer is not registered on the server yet. Sync the agent app first.');

    const receiptNumber = 'AGR-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const totalValue = byBag ? Math.round(units * pricePerUnit * 100) / 100 : weight && price ? weight * price : null;
    if (byBag) await this.ensureBagColumns();

    await this.ensureBagColumns();
    try {
      const result = await this.repo.query(
        `INSERT INTO intake_receipts
         (receipt_number, farmer_id, crop_type, variety, net_weight_kg, price_per_kg, total_value,
          warehouse_id, crop_images, quality_grade, moisture_level, notes, created_by, client_ref,
          units, unit_label, unit_size, price_per_unit)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18) RETURNING *`,
        [
          receiptNumber,
          String(farmerId),
          cropType,
          dto.variety || null,
          weight || null,
          price || null,
          totalValue,
          dto.warehouseId || null,
          dto.cropImages ? JSON.stringify(dto.cropImages) : null,
          grade,
          moisture ? String(moisture) : null,
          notes,
          dto.createdBy || null,
          clientRef,
          byBag ? units : null,
          byBag ? String(dto.unitLabel || dto.unit_label || 'bag').slice(0, 40) : null,
          byBag ? unitSize : null,
          byBag ? pricePerUnit : null,
        ],
      );
      await this.ensureStorageFee(result[0]);
      return result[0];
    } catch (e: any) {
      // Two identical requests arrived at once: the database refused the second, so return the first
      const code = e?.code || e?.driverError?.code;
      if (clientRef && code === '23505') {
        const again = await this.repo.query(`SELECT * FROM intake_receipts WHERE client_ref = $1 LIMIT 1`, [clientRef]);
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
