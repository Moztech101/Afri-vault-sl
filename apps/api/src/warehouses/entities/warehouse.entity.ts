import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('warehouses')
export class Warehouse {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  warehouse_code: string;

  @Column()
  warehouse_name: string;

  @Column()
  district: string;

  @Column()
  chiefdom: string;

  @Column()
  village: string;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  capacity_kg: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0 })
  current_occupancy_kg: number;

  @Column({ type: 'text', nullable: true })
  gps_coordinates: string;

  @Column({ default: true })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
