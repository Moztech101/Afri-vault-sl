import { Injectable, UnauthorizedException } from '@nestjs/common';

// The last 8 digits identify a phone number, whatever prefix was typed (+232, 232, 0)
const last8 = (v: any) => String(v || '').replace(/\D/g, '').slice(-8);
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
    const phone = String(dto.phone || '').trim();
    const email = String(dto.email || '').trim();
    if (last8(phone).length < 8) throw new Error('Enter a valid phone number');

    // One account per phone number and per email
    const phoneTaken = await this.repo.query(
      `SELECT id FROM buyer_accounts WHERE right(regexp_replace(COALESCE(phone, ''), '\\D', '', 'g'), 8) = $1 LIMIT 1`,
      [last8(phone)],
    );
    if (phoneTaken[0]) throw new Error('Phone number already registered');
    if (email) {
      const emailTaken = await this.repo.query(`SELECT id FROM buyer_accounts WHERE lower(email) = lower($1) LIMIT 1`, [email]);
      if (emailTaken[0]) throw new Error('Email already registered');
    }

    const result = await this.repo.query(
      `INSERT INTO buyer_accounts (company_name, contact_person, phone, email, password, buyer_type, location, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'active') 
       RETURNING id, company_name, contact_person, phone, email, buyer_type, location`,
      [dto.companyName, dto.contactPerson, phone, email || null, dto.password, dto.buyerType || 'trader', dto.location]
    );
    return result[0];
  }

  // The same way of finding an account as the marketplace sign-in: by phone (last 8 digits) or by email
  async login(identifier: string, password: string) {
    const ident = String(identifier || '').trim();
    if (!ident || !password) throw new UnauthorizedException('Invalid phone or password');
    const rows = ident.includes('@')
      ? await this.repo.query(`SELECT * FROM buyer_accounts WHERE lower(email) = lower($1) AND status = 'active' LIMIT 5`, [ident])
      : last8(ident).length >= 8
        ? await this.repo.query(
            `SELECT * FROM buyer_accounts WHERE right(regexp_replace(COALESCE(phone, ''), '\\D', '', 'g'), 8) = $1 AND status = 'active' LIMIT 5`,
            [last8(ident)],
          )
        : [];
    const buyer = rows.find((r: any) => r.password && String(r.password) === String(password));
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
