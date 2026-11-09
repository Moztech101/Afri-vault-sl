import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Farmer } from './entities/farmer.entity';

@Injectable()
export class FarmersService {
  constructor(
    @InjectRepository(Farmer)
    private farmerRepository: Repository<Farmer>,
  ) {}

  // Normalize any Sierra Leone phone format to 232XXXXXXXX
  private normalizePhone(phone: any): string | null {
    if (!phone) return null;
    const digits = String(phone).replace(/[^\d]/g, '');
    if (!digits) return null;
    if (digits.startsWith('232')) return digits;
    if (digits.startsWith('0')) return '232' + digits.slice(1);
    return '232' + digits;
  }

  async create(dto: any) {
    // Accept both camelCase (from forms) and snake_case keys
    const pick = (...keys: string[]) => {
      for (const k of keys) {
        if (dto[k] !== undefined && dto[k] !== null && dto[k] !== '') return dto[k];
      }
      return null;
    };

    const phone = this.normalizePhone(pick('phone', 'phoneNumber', 'phone_number'));

    const rows = await this.farmerRepository.query(
      `INSERT INTO farmers
         (id, full_name, phone, location, farm_size, id_number, photo_url, id_photo_url, pin, status, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, 'active', NOW())
       RETURNING *`,
      [
        pick('full_name', 'fullName', 'name'),
        phone,
        pick('location', 'village', 'address'),
        pick('farm_size', 'farmSize'),
        pick('id_number', 'idNumber'),
        pick('photo_url', 'photoUrl'),
        pick('id_photo_url', 'idPhotoUrl'),
        pick('pin', 'PIN'),
      ]
    );
    return rows[0];
  }

    findAll() {
    return this.farmerRepository.query(
      `SELECT id, full_name, phone, location, farm_size, id_number, photo_url, id_photo_url, status, created_at
       FROM farmers ORDER BY created_at DESC`
    );
  }

  findOne(id: string) {
    return this.farmerRepository.findOne({ where: { id } });
  }

  async findByPhone(phone: string) {
    const digits = (phone || '').replace(/[^\d]/g, '');
    if (digits.length < 8) return null;
    const last8 = digits.slice(-8);
    const rows = await this.farmerRepository.query(
      `SELECT * FROM farmers
       WHERE right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = $1
       LIMIT 1`,
      [last8]
    );
    return rows[0] || null;
  }
}
