
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Warehouse } from './entities/warehouse.entity';

@Injectable()
export class WarehousesService {
  constructor(@InjectRepository(Warehouse) private readonly repo: Repository<Warehouse>) {}

  async findAll() {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const w = await this.repo.findOne({ where: { id } as any });
    if (!w) throw new NotFoundException('Warehouse not found');
    return w;
  }

  async create(data: any) {
    return this.repo.save(this.repo.create(data as any));
  }

  async seedWarehouses() {
    const defaults = [
      { warehouseName: 'Freetown Central Warehouse', location: 'Cockerill', district: 'Western Area', chiefdom: 'Freetown', capacityKg: 500000 },
      { warehouseName: 'Bo Regional Warehouse', location: 'Bo Town', district: 'Bo', chiefdom: 'Bo', capacityKg: 300000 },
      { warehouseName: 'Makeni Warehouse', location: 'Makeni City', district: 'Bombali', chiefdom: 'Makeni', capacityKg: 250000 },
      { warehouseName: 'Kenema Warehouse', location: 'Kenema Town', district: 'Kenema', chiefdom: 'Kenema', capacityKg: 200000 },
      { warehouseName: 'Waterloo Community Store', location: 'Waterloo', district: 'Western Area', chiefdom: 'Waterloo', capacityKg: 50000 },
    ];
    for (const w of defaults) {
      const exists = await this.repo.findOne({ where: { warehouseName: w.warehouseName } as any });
      if (!exists) await this.repo.save(w as any);
    }
    return { seeded: true };
  }
}
