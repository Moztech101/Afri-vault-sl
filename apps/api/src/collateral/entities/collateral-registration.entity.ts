import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  OneToOne, JoinColumn
} from 'typeorm';
import { IntakeReceipt } from '../../intake/entities/intake-receipt.entity';

@Entity('collateral_registrations')
export class CollateralRegistration {
  @PrimaryGeneratedColumn('uuid')
  collateral_id: string;

  @Column({ type: 'uuid', unique: true })
  receipt_id: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  registry_ref: string;

  @Column({ type: 'varchar', length: 16, default: 'pending' })
  registry_status: string;

  @Column({ type: 'varchar', length: 128, nullable: true })
  secured_party: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  loan_amount: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  interest_rate: number;

  @Column({ type: 'date', nullable: true })
  maturity_date: Date;

  @Column({ type: 'timestamptz', nullable: true })
  registered_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  released_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @OneToOne(() => IntakeReceipt)
  @JoinColumn({ name: 'receipt_id' })
  receipt: IntakeReceipt;
}
