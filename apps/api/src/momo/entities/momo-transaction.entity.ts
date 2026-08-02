import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Index
} from 'typeorm';
import { IntakeReceipt } from '../../intake/entities/intake-receipt.entity';
import { Farmer } from '../../farmers/entities/farmer.entity';

@Entity('momo_transactions')
@Index(['farmer_id'])
@Index(['status'])
export class MomoTransaction {
  @PrimaryGeneratedColumn('uuid')
  momo_txn_id: string;

  @Column({ type: 'varchar', length: 16 })
  provider: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  provider_txn_id: string;

  @Column({ type: 'uuid', nullable: true })
  receipt_id: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount: number;

  @Column({ type: 'varchar', length: 3, default: 'SLL' })
  currency: string;

  @Column({ type: 'varchar', length: 20 })
  phone_number: string;

  @Column({ type: 'varchar', length: 16, default: 'pending' })
  status: string;

  @Column({ type: 'text', nullable: true })
  status_message: string;

  @Column({ type: 'jsonb', nullable: true })
  request_payload: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  response_payload: Record<string, any>;

  @Column({ type: 'smallint', default: 0 })
  retry_count: number;

  @Column({ type: 'timestamptz', nullable: true })
  completed_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @ManyToOne(() => IntakeReceipt, receipt => receipt.momoTransactions)
  @JoinColumn({ name: 'receipt_id' })
  receipt: IntakeReceipt;

  @ManyToOne(() => Farmer)
  @JoinColumn({ name: 'farmer_id' })
  farmer: Farmer;
}
