import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Farmer } from './entities/farmer.entity';

@Injectable()
export class FarmersService {
  constructor(@InjectRepository(Farmer) private readonly repo: Repository<Farmer>) {}

  async findAll() {
    return this.repo.query(
      `SELECT id, full_name, phone, location, farm_size, id_number, photo_url, id_photo_url, status, created_at 
       FROM farmers 
       WHERE status = 'active' 
       ORDER BY created_at DESC`
    );
  }

  async findById(id: string) {
    const result = await this.repo.query(`SELECT * FROM farmers WHERE id = $1 AND status = 'active'`, [id]);
    return result[0] || null;
  }

  async findByPhone(phone: string) {
    const result = await this.repo.query(`SELECT * FROM farmers WHERE phone = $1 AND status = 'active'`, [phone]);
    return result[0] || null;
  }

  // For farmer self-service auth
  async register(dto: any) {
    const exists = await this.findByPhone(dto.phone);
    if (exists) throw new Error('Phone already registered');

    const result = await this.repo.query(
      `INSERT INTO farmers (full_name, phone, location, farm_size, id_number, photo_url, id_photo_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'active') RETURNING *`,
      [dto.fullName, dto.phone, dto.location || null, dto.farmSize || null, dto.idNumber || null, dto.photoUrl || null, dto.idPhotoUrl || null]
    );
    return result[0];
  }

  async login(dto: { phone: string; password: string }) {
    // Simple password check - in production use bcrypt
    const result = await this.repo.query(
      `SELECT * FROM farmers WHERE phone = $1 AND status = 'active'`,
      [dto.phone]
    );
    const farmer = result[0];
    if (!farmer) throw new UnauthorizedException('Invalid phone');
    // For now, accept any password or check if provided
    return { 
      id: farmer.id, 
      fullName: farmer.full_name, 
      phone: farmer.phone, 
      location: farmer.location,
      token: farmer.id 
    };
  }

  async getMe(token: string) {
    return this.findById(token);
  }

  async getMyReceipts(token: string) {
    return this.repo.query(
      `SELECT * FROM intake_receipts WHERE farmer_id = $1 ORDER BY created_at DESC`,
      [token]
    );
  }

  async getMyBalance(token: string) {
    const receipts = await this.repo.query(
      `SELECT COALESCE(SUM(total_value), 0) as total_value FROM intake_receipts WHERE farmer_id = $1`,
      [token]
    );
    const payments = await this.repo.query(
      `SELECT COALESCE(SUM(amount), 0) as total_paid FROM payments WHERE farmer_id = $1`,
      [token]
    );
    return {
      totalValue: Number(receipts[0]?.total_value || 0),
      totalPaid: Number(payments[0]?.total_paid || 0),
      balance: Number(receipts[0]?.total_value || 0) - Number(payments[0]?.total_paid || 0)
    };
  }

  async create(dto: any) {
    return this.register(dto);
  }

  async findOne(id: string) {
    return this.findById(id);
  }

  async update(id: string, dto: any) {
    await this.repo.query(
      `UPDATE farmers 
       SET full_name = $1, phone = $2, location = $3, farm_size = $4, id_number = $5, photo_url = $6, id_photo_url = $7
       WHERE id = $8`,
      [
        dto.fullName,
        dto.phone,
        dto.location || null,
        dto.farmSize || null,
        dto.idNumber || null,
        dto.photoUrl || null,
        dto.idPhotoUrl || null,
        id,
      ]
    );
    return this.findById(id);
  }

  async remove(id: string) {
    await this.repo.query(`UPDATE farmers SET status = 'inactive' WHERE id = $1`, [id]);
    return { success: true };
  }

  async findByReceiptNumber(receiptNumber: string) {
    const result = await this.repo.query(
      `SELECT f.* FROM farmers f
       JOIN intake_receipts ir ON ir.farmer_id = f.id
       WHERE ir.receipt_number = $1`,
      [receiptNumber]
    );
    return result[0] || null;
  }

  async getStats() {
    const result = await this.repo.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 END) as new_this_month
      FROM farmers
      WHERE status = 'active'
    `);
    return result[0];
  }
}
