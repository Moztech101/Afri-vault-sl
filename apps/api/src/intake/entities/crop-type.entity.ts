import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { GradeTier } from './grade-tier.entity';

@Entity('crop_types')
export class CropType {
  @PrimaryGeneratedColumn('smallserial')
  crop_type_id: number;

  @Column({ type: 'varchar', length: 64, unique: true })
  crop_name: string;

  @Column({ type: 'varchar', length: 16, unique: true })
  crop_code: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  category: string;

  @Column({ type: 'varchar', length: 16, default: 'kg' })
  unit_default: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @OneToMany(() => GradeTier, tier => tier.cropType)
  gradeTiers: GradeTier[];
}
