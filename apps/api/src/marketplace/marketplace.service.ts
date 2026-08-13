import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class MarketplaceService {
  constructor(
    @InjectRepository('CompanyStock') private readonly stockRepo: Repository<any>,
    @InjectRepository('Farmer') private readonly farmerRepo: Repository<any>,
  ) {}

  async getAvailableStock() {
    return this.stockRepo.query(`
      SELECT cs.*, w.name as warehouse_name
      FROM company_stock cs
      LEFT JOIN warehouses w ON cs.warehouse_id = w.id
      WHERE cs.status = 'in_stock'
      ORDER BY cs.created_at DESC
    `);
  }

  async getStockWithFarmerDetails() {
    const stock = await this.getAvailableStock();
    for (const item of stock) {
      if (item.receipt_id) {
        const farmerResult = await this.farmerRepo.query(
          `SELECT f.full_name, f.phone, f.location 
           FROM farmers f
           JOIN intake_receipts ir ON ir.farmer_id = f.id
           WHERE ir.id = $1`,
          [item.receipt_id]
        );
        const farmer = farmerResult[0];
        item.farmer_name = farmer ? farmer.full_name : 'Unknown';
        item.farmer_phone = farmer ? farmer.phone : 'N/A';
        item.farmer_location = farmer ? farmer.location : 'N/A';
      } else {
        item.farmer_name = 'Unknown';
        item.farmer_phone = 'N/A';
        item.farmer_location = 'N/A';
      }
    }
    return stock;
  }
}
