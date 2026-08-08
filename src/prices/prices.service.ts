import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Price } from './entities/price.entity';

@Injectable()
export class PricesService {
  constructor(
    @InjectRepository(Price)
    private readonly priceRepository: Repository<Price>,
  ) {}

  async findLatest() {
    const result = await this.priceRepository.query(`
      SELECT DISTINCT ON (crop_type, variety) *
      FROM prices
      ORDER BY crop_type, variety, date DESC
    `);
    return result;
  }

  async findByCrop(cropType: string) {
    return this.priceRepository.find({
      where: { cropType } as any,
      order: { date: 'DESC' },
      take: 30,
    });
  }

  async create(data: any) {
    const price = this.priceRepository.create(data as any);
    return this.priceRepository.save(price);
  }

  async seedPrices() {
    const today = new Date().toISOString().split('T')[0];
    const defaultPrices = [
      { cropType: 'Rice', variety: 'NERICA', grade: 'A', pricePerKg: 8500, marketLocation: 'Freetown', date: today },
      { cropType: 'Rice', variety: 'NERICA', grade: 'B', pricePerKg: 7200, marketLocation: 'Freetown', date: today },
      { cropType: 'Cassava', variety: 'Local', grade: 'A', pricePerKg: 2500, marketLocation: 'Freetown', date: today },
      { cropType: 'Groundnut', variety: 'Local', grade: 'A', pricePerKg: 12000, marketLocation: 'Freetown', date: today },
      { cropType: 'Palm Oil', variety: 'Local', grade: 'A', pricePerKg: 15000, marketLocation: 'Freetown', date: today },
      { cropType: 'Cocoa', variety: 'Local', grade: 'A', pricePerKg: 35000, marketLocation: 'Freetown', date: today },
      { cropType: 'Coffee', variety: 'Local', grade: 'A', pricePerKg: 28000, marketLocation: 'Freetown', date: today },
    ];

    for (const p of defaultPrices) {
      const exists = await this.priceRepository.findOne({
        where: { cropType: p.cropType, variety: p.variety, date: p.date } as any,
      });
      if (!exists) {
        await this.priceRepository.save(p as any);
      }
    }
    return { seeded: true };
  }
}
