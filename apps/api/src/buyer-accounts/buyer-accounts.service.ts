import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BuyerAccount } from './entities/buyer-account.entity';

@Injectable()
export class BuyerAccountsService {
  constructor(@InjectRepository(BuyerAccount) private readonly repo: Repository<BuyerAccount>) {}

  async findAll() {
    return this.repo.query(
      `SELECT id, company_name, contact_person, phone, email, buyer_type, location, status, created_at 
       FROM buyer_accounts 
       ORDER BY created_at DESC`
    );
  }

  async findById(id: string) {
    const result = await this.repo.query(
      `SELECT id, company_name, contact_person, phone, email, buyer_type, location, status 
       FROM buyer_accounts WHERE id = $1`, 
      [id]
    );
    return result[0] || null;
  }

  async register(dto: any) {
    const exists = await this.repo.query(
      `SELECT * FROM buyer_accounts WHERE phone = $1`, 
      [dto.phone]
    );
    if (exists[0]) throw new Error('Phone number already registered');

    const result = await this.repo.query(
      `INSERT INTO buyer_accounts (company_name, contact_person, phone, email, password, buyer_type, location, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'active') 
       RETURNING id, company_name, contact_person, phone, email, buyer_type, location`,
      [dto.companyName, dto.contactPerson, dto.phone, dto.email, dto.password, dto.buyerType || 'trader', dto.location]
    );
    return result[0];
  }

  async login(phone: string, password: string) {
    const result = await this.repo.query(
      `SELECT * FROM buyer_accounts WHERE phone = $1 AND password = $2 AND status = 'active'`, 
      [phone, password]
    );
    const buyer = result[0];
    if (!buyer) throw new UnauthorizedException('Invalid phone or password');
    return { 
      id: buyer.id, 
      companyName: buyer.company_name, 
      contactPerson: buyer.contact_person, 
      phone: buyer.phone, 
      email: buyer.email, 
      buyerType: buyer.buyer_type 
    };
  }
}
