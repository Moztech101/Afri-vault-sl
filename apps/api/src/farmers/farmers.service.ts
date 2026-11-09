import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomInt } from 'crypto';
import { Farmer } from './entities/farmer.entity';

const MAX_IMAGE_CHARS = 2_000_000; // ~1.5 MB of base64 text per image

@Injectable()
export class FarmersService {
  constructor(
    @InjectRepository(Farmer)
    private farmerRepository: Repository<Farmer>,
  ) {}

  private normalizePhone(phone: any): string | null {
    if (!phone) return null;
    const digits = String(phone).replace(/[^\d]/g, '');
    if (digits.length < 8) return null;
    if (digits.startsWith('232')) return digits;
    if (digits.startsWith('0')) return '232' + digits.slice(1);
    return '232' + digits;
  }

  async isAdmin(adminId?: string): Promise<boolean> {
    if (!adminId) return false;
    try {
      const rows = await this.farmerRepository.query(
        `SELECT 1 FROM admins WHERE id::text = $1 LIMIT 1`,
        [adminId],
      );
      return rows.length > 0;
    } catch {
      return false;
    }
  }

  async create(dto: any) {
    const pick = (...keys: string[]) => {
      for (const k of keys) {
        if (dto[k] !== undefined && dto[k] !== null && String(dto[k]).trim() !== '') {
          return typeof dto[k] === 'string' ? dto[k].trim() : dto[k];
        }
      }
      return null;
    };

    const first = pick('firstName', 'first_name');
    const last = pick('lastName', 'last_name');
    const fullName =
      pick('full_name', 'fullName', 'name') || [first, last].filter(Boolean).join(' ') || null;
    const nationalId = pick('id_number', 'idNumber', 'nationalId', 'national_id');
    const phone = this.normalizePhone(pick('phone', 'phoneNumber', 'phone_number'));

    if (!fullName) throw new BadRequestException('Full name is required');
    if (!nationalId) throw new BadRequestException('National ID number is required');
    if (!phone) throw new BadRequestException('A valid phone number is required');

    const village = pick('village');
    const chiefdom = pick('chiefdom');
    const district = pick('district');
    const location =
      pick('location') || [village, chiefdom, district].filter(Boolean).join(', ') || null;

    const photo = pick('photoBase64', 'photo_url', 'photoUrl', 'photo');
    const idPhoto = pick('idCardBase64', 'id_photo_url', 'idPhotoUrl', 'idPhoto');
    if ((photo && String(photo).length > MAX_IMAGE_CHARS) || (idPhoto && String(idPhoto).length > MAX_IMAGE_CHARS)) {
      throw new BadRequestException('Photo is too large. Please use a smaller image.');
    }

    // Duplicate checks
    const last8 = phone.slice(-8);
    const dupPhone = await this.farmerRepository.query(
      `SELECT id FROM farmers WHERE right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = $1 LIMIT 1`,
      [last8],
    );
    if (dupPhone.length) throw new BadRequestException('A farmer with this phone number already exists');

    const dupId = await this.farmerRepository.query(
      `SELECT id FROM farmers WHERE lower(id_number) = lower($1) LIMIT 1`,
      [nationalId],
    );
    if (dupId.length) throw new BadRequestException('A farmer with this National ID already exists');

    // PIN: use a valid one if given, otherwise generate a 4-digit PIN
    const givenPin = pick('pin', 'PIN');
    const pin = givenPin && /^\d{4,6}$/.test(String(givenPin)) ? String(givenPin) : String(randomInt(1000, 10000));

    const rows = await this.farmerRepository.query(
      `INSERT INTO farmers
         (id, full_name, phone, location, farm_size, id_number, photo_url, id_photo_url, pin, status, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, 'active', NOW())
       RETURNING id, full_name, phone, location, farm_size, id_number, status, created_at`,
      [fullName, phone, location, pick('farm_size', 'farmSize'), nationalId, photo, idPhoto, pin],
    );

    // The PIN is returned only here, so the agent can give it to the farmer
    return { ...rows[0], pin };
  }

  // List: no PINs and no photos (photos are large and private)
  findAll() {
    return this.farmerRepository.query(
      `SELECT id, full_name, phone, location, farm_size, id_number, status, created_at,
              (photo_url IS NOT NULL) AS has_photo,
              (id_photo_url IS NOT NULL) AS has_id_photo
       FROM farmers ORDER BY created_at DESC`,
    );
  }

  async findOne(id: string) {
    const rows = await this.farmerRepository.query(
      `SELECT id, full_name, phone, location, farm_size, id_number, status, created_at
       FROM farmers WHERE id::text = $1`,
      [id],
    );
    return rows[0] || null;
  }

  async getPhotos(id: string) {
    const rows = await this.farmerRepository.query(
      `SELECT photo_url, id_photo_url FROM farmers WHERE id::text = $1`,
      [id],
    );
    return rows[0] || { photo_url: null, id_photo_url: null };
  }

  async findByPhone(phone: string) {
    const digits = (phone || '').replace(/[^\d]/g, '');
    if (digits.length < 8) return null;
    const last8 = digits.slice(-8);
    const rows = await this.farmerRepository.query(
      `SELECT * FROM farmers
       WHERE right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = $1
       LIMIT 1`,
      [last8],
    );
    return rows[0] || null;
  }
}
