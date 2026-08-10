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
}
