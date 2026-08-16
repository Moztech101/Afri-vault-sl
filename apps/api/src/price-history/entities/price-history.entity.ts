import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('price_history')
export class PriceHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'crop_type', nullable: true })
  crop_type: string;

  @Column({ nullable: true })
  variety: string;

  @Column({ name: 'price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  price_per_kg: number;

  @Column({ name: 'price_type', nullable: true })
  price_type: string;

  @Column({ nullable: true })
  source: string;

  @CreateDateColumn({ name: 'recorded_at', nullable: true })
  recorded_at: Date;
}
