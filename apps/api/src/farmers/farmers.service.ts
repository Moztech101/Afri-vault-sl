import { Injectable } from '@nestjs/common';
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
    const result = await this.repo.query(`SELECT * FROM farmers WHERE id = $1`, [id]);
    return result[0] || null;
  }

  async findByPhone(phone: string) {
    const result = await this.repo.query(`SELECT * FROM farmers WHERE phone = $1 AND status = 'active'`, [phone]);
    return result[0] || null;
  }

  async create(dto: any) {
    const result = await this.repo.query(
      `INSERT INTO farmers (full_name, phone, location, farm_size, id_number, photo_url, id_photo_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'active') RETURNING *`,
      [
        dto.fullName,
        dto.phone,
        dto.location || null,
        dto.farmSize || null,
        dto.idNumber || null,
        dto.photoUrl || null,
        dto.idPhotoUrl || null,
      ]
    );
    return result[0];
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
