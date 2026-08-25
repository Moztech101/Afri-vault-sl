import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from '../admins/entities/admin.entity';

@Injectable()
export class AuthService {
  constructor(@InjectRepository(Admin) private readonly repo: Repository<Admin>) {}

  async validateAdmin(username: string, password: string) {
    const result = await this.repo.query(
      `SELECT * FROM admins WHERE username = $1 AND password = $2`,
      [username, password]
    );
    const admin = result[0];
    if (!admin) throw new UnauthorizedException('Invalid credentials');
    return { id: admin.id, username: admin.username, role: admin.role, fullName: admin.full_name };
  }

  async findById(id: string) {
    const result = await this.repo.query(`SELECT * FROM admins WHERE id = $1`, [id]);
    return result[0] || null;
  }

  async findAll() {
    return this.repo.query(`SELECT id, username, role, full_name, created_at FROM admins ORDER BY created_at DESC`);
  }

  async changePassword(adminId: string, currentPassword: string, newPassword: string) {
    const result = await this.repo.query(
      `SELECT * FROM admins WHERE id = $1 AND password = $2`,
      [adminId, currentPassword]
    );
    if (!result[0]) throw new UnauthorizedException('Current password is incorrect');

    await this.repo.query(
      `UPDATE admins SET password = $1 WHERE id = $2`,
      [newPassword, adminId]
    );
    return { success: true, message: 'Password changed successfully' };
  }

  async createAdmin(dto: { username: string; password: string; role: string; fullName: string }) {
    const exists = await this.repo.query(`SELECT * FROM admins WHERE username = $1`, [dto.username]);
    if (exists[0]) throw new Error('Username already exists');
    const result = await this.repo.query(
      `INSERT INTO admins (username, password, role, full_name) VALUES ($1, $2, $3, $4) RETURNING id, username, role, full_name, created_at`,
      [dto.username, dto.password, dto.role, dto.fullName]
    );
    return result[0];
  }

  async deactivateAdmin(id: string) {
    // No 'status' column exists on this table — delete instead, or add a status column first (see note below)
    await this.repo.query(`DELETE FROM admins WHERE id = $1`, [id]);
    return { success: true };
  }
}
