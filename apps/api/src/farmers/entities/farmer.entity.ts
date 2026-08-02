import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  Index, ManyToOne, JoinColumn, OneToMany
} from 'typeorm';
import { IntakeReceipt } from '../../intake/entities/intake-receipt.entity';
import { District } from '../../common/entities/district.entity';

@Entity('farmers')
@Index(['national_id'], { where: 'national_id IS NOT NULL' })
@Index(['phone_number'])
export class Farmer {
  @PrimaryGeneratedColumn('uuid')
  farmer_id: string;

  @Column({ type: 'varchar', length: 32, unique: true })
  farmer_code: string;

  @Column({ type: 'varchar', length: 128 })
  full_name: string;

  @Column({ type: 'varchar', length: 20 })
  phone_number: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  national_id: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  national_id_encrypted: string;

  @Column({ type: 'int', nullable: true })
  village_id: number;

  @Column({ type: 'smallint', nullable: true })
  district_id: number;

  @Column({ type: 'int', nullable: true })
  chiefdom_id: number;

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  gps_latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  gps_longitude: number;

  @Column({ type: 'varchar', length: 16, nullable: true })
  momo_provider: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  momo_account: string;

  @Column({ type: 'smallint', default: 50 })
  trust_score: number;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  @OneToMany(() => IntakeReceipt, receipt => receipt.farmer)
  receipts: IntakeReceipt[];

  @ManyToOne(() => District, { nullable: true })
  @JoinColumn({ name: 'district_id' })
  district: District;
}
