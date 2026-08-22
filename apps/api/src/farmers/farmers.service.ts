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

  create(createFarmerDto: any) {
    const normalized = {
      ...createFarmerDto,
      phone: this.normalizePhone(createFarmerDto.phone),
    };
    const farmer = this.farmerRepository.create(normalized);
    return this.farmerRepository.save(farmer);
  }

  findAll() {
    return this.farmerRepository.find();
  }

  findOne(id: string) {
    return this.farmerRepository.findOne({ where: { id } });
  }

  findByPhone(phone: string) {
    const normalized = this.normalizePhone(phone);
    return this.farmerRepository.findOne({ where: { phone: normalized } });
  }
}
