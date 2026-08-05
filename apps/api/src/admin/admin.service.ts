import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from '../intake/entities/intake-receipt.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { Farmer } from '../farmers/entities/farmer.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(IntakeReceipt)
    private intakeRepo: Repository<IntakeReceipt>,
    @InjectRepository(Warehouse)
    private warehouseRepo: Repository<Warehouse>,
    @InjectRepository(Farmer)
    private farmerRepo: Repository<Farmer>,
  ) {}

  async getDashboardStats() {
    const [totalFarmers, totalWarehouses, totalReceipts, totalWeight] = await Promise.all([
      this.farmerRepo.count(),
      this.warehouseRepo.count(),
      this.intakeRepo.count(),
      this.intakeRepo.createQueryBuilder('r').select('SUM(r.net_weight_kg)', 'sum').getRawOne(),
    ]);

    const pendingReceipts = await this.intakeRepo.count({ where: { status: 'PENDING' } });
    const storedReceipts = await this.intakeRepo.count({ where: { status: 'STORED' } });
    const dispatchedReceipts = await this.intakeRepo.count({ where: { status: 'DISPATCHED' } });

    return {
      totalFarmers,
      totalWarehouses,
      totalReceipts,
      totalWeightKg: Number(totalWeight?.sum || 0),
      pendingReceipts,
      storedReceipts,
      dispatchedReceipts,
    };
  }

  getAllReceipts() {
    return this.intakeRepo.find();
  }

  async approveReceipt(id: string) {
    await this.intakeRepo.update(id, { status: 'STORED' });
    return { success: true, message: 'Receipt approved and stored' };
  }

  async rejectReceipt(id: string, reason: string) {
    await this.intakeRepo.update(id, { status: 'REJECTED' });
    return { success: true, message: 'Receipt rejected', reason };
  }

  createWarehouse(data: any) {
    const warehouse = this.warehouseRepo.create(data);
    return this.warehouseRepo.save(warehouse);
  }
}
