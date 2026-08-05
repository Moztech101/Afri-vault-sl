import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from '../intake/entities/intake-receipt.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { Farmer } from '../farmers/entities/farmer.entity';

@Injectable()
export class MarketplaceService {
  constructor(
    @InjectRepository(IntakeReceipt)
    private intakeRepo: Repository<IntakeReceipt>,
    @InjectRepository(Warehouse)
    private warehouseRepo: Repository<Warehouse>,
    @InjectRepository(Farmer)
    private farmerRepo: Repository<Farmer>,
  ) {}

  async getListings() {
    const receipts = await this.intakeRepo.find({ where: { status: 'STORED' } });
    const result = [];
    for (const r of receipts) {
      const warehouse = await this.warehouseRepo.findOne({ where: { id: r.warehouse_id } });
      const farmer = await this.farmerRepo.findOne({ where: { id: r.farmer_id } });
      result.push({
        receipt_id: r.uuid,
        receipt_number: r.receipt_number,
        crop_type: r.crop_type_code,
        grade: r.grade_name,
        net_weight_kg: r.net_weight_kg,
        gross_value: r.gross_value,
        price_per_kg: r.gross_value / r.net_weight_kg,
        warehouse: warehouse?.warehouse_name || 'Unknown',
        district: warehouse?.district || 'Unknown',
        farmer_name: farmer ? `${farmer.first_name} ${farmer.last_name}` : 'Unknown',
        status: r.status,
        listed_at: r.created_at,
      });
    }
    return result;
  }

  async getListingDetail(id: string) {
    const receipt = await this.intakeRepo.findOne({ where: { uuid: id } });
    if (!receipt) return { error: 'Not found' };
    const warehouse = await this.warehouseRepo.findOne({ where: { id: receipt.warehouse_id } });
    const farmer = await this.farmerRepo.findOne({ where: { id: receipt.farmer_id } });
    return {
      receipt,
      warehouse,
      farmer,
      price_per_kg: receipt.gross_value / receipt.net_weight_kg,
    };
  }

  createInquiry(data: any) {
    // In production, this would send email/SMS to warehouse manager
    return {
      success: true,
      message: 'Inquiry received. A warehouse manager will contact you shortly.',
      inquiry_id: `INQ-${Date.now()}`,
      ...data,
    };
  }
}
