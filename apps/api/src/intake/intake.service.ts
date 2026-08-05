import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { CreateIntakeDto } from './dto/create-intake.dto';

@Injectable()
export class IntakeService {
  constructor(
    @InjectRepository(IntakeReceipt)
    private intakeRepo: Repository<IntakeReceipt>,
  ) {}

  async create(createIntakeDto: CreateIntakeDto): Promise<IntakeReceipt> {
    const receipt = this.intakeRepo.create(createIntakeDto);
    return this.intakeRepo.save(receipt);
  }

  async findAll(): Promise<IntakeReceipt[]> {
    return this.intakeRepo.find();
  }

  async findOne(receipt_number: string): Promise<IntakeReceipt> {
    const receipt = await this.intakeRepo.findOne({ where: { receipt_number } });
    if (!receipt) {
      throw new NotFoundException(`Receipt ${receipt_number} not found`);
    }
    return receipt;
  }
}
