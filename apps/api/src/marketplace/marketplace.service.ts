
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyStock } from '../company-stock/entities/company-stock.entity';
import { Farmer } from '../farmers/entities/farmer.entity';

@Injectable()
export class MarketplaceService {
  constructor(
    @InjectRepository(CompanyStock)
    private readonly stockRepo: Repository<CompanyStock>,
    @InjectRepository(Farmer)
    private readonly farmerRepo: Repository<Farmer>,
  ) {}

  async getListings() {
    return this.stockRepo.query(`
      SELECT cs.*, w.name as warehouse_name
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id = w.id
      WHERE cs.status = 'in_stock'
      ORDER BY cs.created_at DESC
    `);
  }

  async getListingDetail(id: string) {
    const result = await this.stockRepo.query(`
      SELECT cs.*, w.name as warehouse_name
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id = w.id
      WHERE cs.id = $1
    `, [id]);
    return result[0] || null;
  }

  async createInquiry(data: any) {
    // Store buyer inquiry/lead
    return { success: true, message: 'Inquiry received', data };
  }

  async login(dto: any) {
    // Buyer login through marketplace (delegates to buyer-accounts)
    return { success: true, message: 'Use /buyer-accounts/login endpoint' };
  }
}
