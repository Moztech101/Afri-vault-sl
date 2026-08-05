import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Farmer } from './entities/farmer.entity';
import { CreateFarmerDto } from './dto/create-farmer.dto';

@Injectable()
export class FarmersService {
  constructor(
    @InjectRepository(Farmer)
    private farmerRepo: Repository<Farmer>,
  ) {}

  async findAll(): Promise<Farmer[]> {
    return this.farmerRepo.find();
  }

  async findOne(id: string): Promise<Farmer> {
    return this.farmerRepo.findOne({ where: { id } });
  }

  async create(createFarmerDto: CreateFarmerDto): Promise<Farmer> {
    const farmer = this.farmerRepo.create(createFarmerDto);
    return this.farmerRepo.save(farmer);
  }
}
