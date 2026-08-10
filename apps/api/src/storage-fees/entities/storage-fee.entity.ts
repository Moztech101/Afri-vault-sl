import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('storage_fees')
export class StorageFee {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'receipt_id' }) receiptId: string;
  @Column({ name: 'farmer_id' }) farmerId: string;
  @Column({ name: 'net_weight_kg', type: 'decimal', precision: 10, scale: 2 }) netWeightKg: number;
  @Column({ name: 'rate_per_kg_per_month', type: 'decimal', precision: 10, scale: 2, default: 100.00 }) ratePerKgPerMonth: number;
  @Column({ name: 'months_stored', default: 1 }) monthsStored: number;
  @Column({ name: 'total_fee', type: 'decimal', precision: 12, scale: 2 }) totalFee: number;
  @Column({ name: 'status', default: 'pending' }) status: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
