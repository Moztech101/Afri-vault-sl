import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Index
} from 'typeorm';
import { IntakeReceipt } from '../../intake/entities/intake-receipt.entity';
import { LedgerAccount } from './ledger-account.entity';

@Entity('financial_ledger')
@Index(['transaction_id'])
@Index(['receipt_id'])
@Index(['account_id', 'entry_date'])
export class FinancialLedger {
  @PrimaryGeneratedColumn('uuid')
  ledger_id: string;

  @Column({ type: 'varchar', length: 32 })
  transaction_id: string;

  @Column({ type: 'uuid', nullable: true })
  receipt_id: string;

  @Column({ type: 'varchar', length: 8 })
  entry_type: string;

  @Column({ type: 'smallint' })
  account_id: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount: number;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  reference_code: string;

  @Column({ type: 'timestamptz' })
  entry_date: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @ManyToOne(() => IntakeReceipt, receipt => receipt.ledgerEntries)
  @JoinColumn({ name: 'receipt_id' })
  receipt: IntakeReceipt;

  @ManyToOne(() => LedgerAccount, account => account.ledgerEntries)
  @JoinColumn({ name: 'account_id' })
  account: LedgerAccount;
}
