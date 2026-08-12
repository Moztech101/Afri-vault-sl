import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('price_history')
export class PriceHistory {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'crop_type' }) cropType: string;
  @Column({ nullable: true }) variety: string;
  @Column({ name: 'price_per_kg', type: 'decimal', precision: 10, scale: 2 }) pricePerKg: number;
  @Column({ name: 'price_type', nullable: true }) priceType: string;
  @Column({ nullable: true }) source: string;
  @CreateDateColumn({ name: 'recorded_at' }) recordedAt: Date;
}
