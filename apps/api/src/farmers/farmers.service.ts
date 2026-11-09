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

  // Normalize any Sierra Leone phone format to a single canonical form: 232XXXXXXXX
  private normalizePhone(phone: string): string {
    if (!phone) return '';
    let digits = phone.replace(/[^\d]/g, ''); // strip +, spaces, dashes

    if (digits.startsWith('232')) {
      return digits;
    }
    if (digits.startsWith('0')) {
      return '232' + digits.slice(1);
    }
    // bare 8-digit number with no prefix at all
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

    const rawPhone = pick('phone', 'phoneNumber', 'phone_number');
    const digits = rawPhone ? String(rawPhone).replace(/[^\d]/g, '') : '';
    const phone = digits
      ? digits.startsWith('232') ? digits : digits.startsWith('0') ? '232' + digits.slice(1) : '232' + digits
      : null;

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
