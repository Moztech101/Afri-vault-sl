import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { FinancialLedger } from './financial-ledger.entity';

@Entity('ledger_accounts')
export class LedgerAccount {
  @PrimaryGeneratedColumn('smallserial')
  account_id: number;

  @Column({ type: 'varchar', length: 16, unique: true })
  account_code: string;

  @Column({ type: 'varchar', length: 128 })
  account_name: string;

  @Column({ type: 'varchar', length: 32 })
  account_type: string;

  @Column({ type: 'smallint', nullable: true })
  parent_account_id: number;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @OneToMany(() => FinancialLedger, entry => entry.account)
  ledgerEntries: FinancialLedger[];
}
