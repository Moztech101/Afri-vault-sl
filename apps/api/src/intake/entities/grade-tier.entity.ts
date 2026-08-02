import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { CropType } from './crop-type.entity';

@Entity('grade_tiers')
export class GradeTier {
  @PrimaryGeneratedColumn('smallserial')
  grade_tier_id: number;

  @Column({ type: 'smallint' })
  crop_type_id: number;

  @Column({ type: 'varchar', length: 16 })
  tier_code: string;

  @Column({ type: 'varchar', length: 64 })
  tier_name: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  moisture_max: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  moisture_min: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  broken_max: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  foreign_max: number;

  @Column({ type: 'decimal', precision: 4, scale: 3, default: 1.000 })
  price_multiplier: number;

  @Column({ type: 'boolean', default: false })
  requires_flag: boolean;

  @Column({ type: 'boolean', default: false })
  is_rejected: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @ManyToOne(() => CropType, crop => crop.gradeTiers)
  @JoinColumn({ name: 'crop_type_id' })
  cropType: CropType;
}
