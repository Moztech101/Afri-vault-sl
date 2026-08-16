import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('intake_receipts')
export class IntakeReceipt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'receipt_number', unique: true, nullable: true })
  receipt_number: string;

  @Column({ name: 'farmer_id', nullable: true })
  farmer_id: string;

  @Column({ name: 'crop_type', nullable: true })
  crop_type: string;

  @Column({ nullable: true })
  variety: string;

  @Column({ name: 'net_weight_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  net_weight_kg: number;

  @Column({ name: 'price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  price_per_kg: number;

  @Column({ name: 'total_value', type: 'decimal', precision: 12, scale: 2, nullable: true })
  total_value: number;

  @Column({ name: 'warehouse_id', nullable: true })
  warehouse_id: string;

  @Column({ name: 'crop_images', type: 'jsonb', nullable: true })
  crop_images: any;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
