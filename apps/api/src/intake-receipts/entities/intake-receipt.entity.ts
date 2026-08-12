import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('intake_receipts')
export class IntakeReceipt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'receipt_number', unique: true })
  receiptNumber: string;

  @Column({ name: 'farmer_id' })
  farmerId: string;

  @Column({ name: 'crop_type' })
  cropType: string;

  @Column({ nullable: true })
  variety: string;

  @Column({ name: 'net_weight_kg', type: 'decimal', precision: 10, scale: 2 })
  netWeightKg: number;

  @Column({ name: 'price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  pricePerKg: number;

  @Column({ name: 'total_value', type: 'decimal', precision: 12, scale: 2, nullable: true })
  totalValue: number;

  @Column({ name: 'warehouse_id', nullable: true })
  warehouseId: string;

  @Column({ name: 'crop_images', type: 'jsonb', nullable: true })
  cropImages: string[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
