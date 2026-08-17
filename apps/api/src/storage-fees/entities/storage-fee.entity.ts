import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('storage_fees')
export class StorageFee {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'receipt_id', nullable: true })
  receipt_id: string;

  @Column({ name: 'farmer_id', nullable: true })
  farmer_id: string;

  @Column({ name: 'crop_type', nullable: true })
  crop_type: string;

  @Column({ name: 'net_weight_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  net_weight_kg: number;

  @Column({ name: 'fee_per_kg_per_month', type: 'decimal', precision: 10, scale: 2, nullable: true })
  fee_per_kg_per_month: number;

  @Column({ name: 'months_stored', type: 'decimal', precision: 5, scale: 2, nullable: true })
  months_stored: number;

  @Column({ name: 'total_fee', type: 'decimal', precision: 12, scale: 2, nullable: true })
  total_fee: number;

  @Column({ name: 'amount_paid', type: 'decimal', precision: 12, scale: 2, default: 0, nullable: true })
  amount_paid: number;

  @Column({ name: 'balance_due', type: 'decimal', precision: 12, scale: 2, nullable: true })
  balance_due: number;

  @Column({ default: 'unpaid', nullable: true })
  status: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
