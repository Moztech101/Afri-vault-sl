import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('warehouses')
export class Warehouse {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'warehouse_name' })
  warehouseName: string;

  @Column({ name: 'location' })
  location: string;

  @Column({ name: 'district' })
  district: string;

  @Column({ name: 'chiefdom', nullable: true })
  chiefdom: string;

  @Column({ name: 'capacity_kg', type: 'decimal', precision: 12, scale: 2, nullable: true })
  capacityKg: number;

  @Column({ name: 'manager_name', nullable: true })
  managerName: string;

  @Column({ name: 'manager_phone', nullable: true })
  managerPhone: string;

  @Column({ name: 'status', default: 'active' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
