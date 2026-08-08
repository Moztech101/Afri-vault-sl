import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('prices')
export class Price {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'crop_type' })
  cropType: string;

  @Column({ name: 'variety', nullable: true })
  variety: string;

  @Column({ name: 'grade', nullable: true })
  grade: string;

  @Column({ name: 'price_per_kg', type: 'decimal', precision: 10, scale: 2 })
  pricePerKg: number;

  @Column({ name: 'market_location', nullable: true })
  marketLocation: string;

  @Column({ name: 'date', type: 'date' })
  date: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
