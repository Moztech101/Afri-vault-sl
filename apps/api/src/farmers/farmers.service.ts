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

  create(createFarmerDto: any) {
    const farmer = this.farmerRepository.create(createFarmerDto);
    return this.farmerRepository.save(farmer);
  }

  findAll() {
    return this.farmerRepository.find();
  }

  findOne(id: string) {
    return this.farmerRepository.findOne({ where: { id } });
  }

  findByPhone(phone: string) {
    return this.farmerRepository.findOne({ where: { phone } });
  }
}
