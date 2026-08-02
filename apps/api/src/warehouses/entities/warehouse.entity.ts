import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn
} from 'typeorm';
import { District } from '../../common/entities/district.entity';

@Entity('warehouses')
export class Warehouse {
  @PrimaryGeneratedColumn('uuid')
  warehouse_id: string;

  @Column({ type: 'varchar', length: 32, unique: true })
  facility_code: string;

  @Column({ type: 'varchar', length: 128 })
  facility_name: string;

  @Column({ type: 'smallint' })
  district_id: number;

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  longitude: number;

  @Column({ type: 'text', nullable: true })
  address_text: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  capacity_tons: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  current_occupancy_kg: number;

  @Column({ type: 'varchar', length: 16, default: 'active' })
  status: string;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  @ManyToOne(() => District)
  @JoinColumn({ name: 'district_id' })
  district: District;
}
