import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Buyer } from './entities/buyer.entity';

@Injectable()
export class BuyersService {
  constructor(@InjectRepository(Buyer) private readonly repo: Repository<Buyer>) {}

  async findAll() {
    return this.repo.query(`SELECT * FROM buyers ORDER BY created_at DESC`);
  }

  async findActive() {
    return this.repo.query(`SELECT * FROM buyers WHERE status = 'active' ORDER BY company_name`);
  }

  async findOne(id: string) {
    const result = await this.repo.query(`SELECT * FROM buyers WHERE id = $1`, [id]);
    return result[0] || null;
  }

  async create(dto: any) {
    const result = await this.repo.query(
      `INSERT INTO buyers (company_name, contact_person, phone, email, buyer_type, location, crops_interested, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'active') RETURNING *`,
      [dto.companyName, dto.contactPerson, dto.phone, dto.email, dto.buyerType, dto.location, dto.cropsInterested]
    );
    return result[0];
  }

  async update(id: string, dto: any) {
    await this.repo.query(
      `UPDATE buyers SET company_name = $1, contact_person = $2, phone = $3, email = $4, 
       buyer_type = $5, location = $6, crops_interested = $7 WHERE id = $8`,
      [dto.companyName, dto.contactPerson, dto.phone, dto.email, dto.buyerType, dto.location, dto.cropsInterested, id]
    );
    return this.findOne(id);
  }

  async deactivate(id: string) {
    await this.repo.query(`UPDATE buyers SET status = 'inactive' WHERE id = $1`, [id]);
    return { success: true };
  }
}
