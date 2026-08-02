import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  Index, ManyToOne, JoinColumn, OneToMany
} from 'typeorm';
import { Farmer } from '../../farmers/entities/farmer.entity';
import { Warehouse } from '../../warehouses/entities/warehouse.entity';
import { GradeTier } from './grade-tier.entity';
import { CropType } from './crop-type.entity';
import { FinancialLedger } from '../../finance/entities/financial-ledger.entity';
import { MomoTransaction } from '../../momo/entities/momo-transaction.entity';

@Entity('intake_receipts')
@Index(['farmer_id'])
@Index(['warehouse_id'])
@Index(['status'])
@Index(['crop_type_id'])
@Index(['grade_tier_id'])
export class IntakeReceipt {
  @PrimaryGeneratedColumn('uuid')
  receipt_id: string;

  @Column({ type: 'varchar', length: 32, unique: true })
  receipt_number: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'uuid' })
  warehouse_id: string;

  @Column({ type: 'uuid' })
  agent_id: string;

  @Column({ type: 'smallint' })
  crop_type_id: number;

  @Column({ type: 'smallint', nullable: true })
  grade_tier_id: number;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  moisture_pct: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  broken_grains_pct: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  foreign_matter_pct: number;

  @Column({ type: 'text', nullable: true })
  visible_defects: string;

  @Column({ type: 'int' })
  num_bags: number;

  @Column({ type: 'decimal', precision: 8, scale: 2 })
  weight_per_bag_kg: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total_weight_kg: number;

  @Column({ type: 'simple-array', nullable: true })
  photo_urls: string[];

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  gps_latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  gps_longitude: number;

  @Column({ type: 'boolean', default: false })
  geofence_verified: boolean;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  market_price_per_kg: number;

  @Column({ type: 'decimal', precision: 4, scale: 3, default: 1.000 })
  grade_multiplier: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  gross_value: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  prior_input_costs: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  outstanding_fees: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  net_value: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 65.00 })
  advance_rate_pct: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  advance_amount: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  balance_amount: number;

  @Column({ type: 'varchar', length: 32, default: 'pending_advance' })
  status: string;

  @Column({ type: 'text', nullable: true })
  rejection_reason: string;

  @Column({ type: 'jsonb', default: {} })
  quality_metadata: Record<string, any>;

  @Column({ type: 'varchar', length: 64, nullable: true })
  device_id: string;

  @CreateDateColumn({ type: 'timestamptz' })
  received_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  @ManyToOne(() => Farmer, farmer => farmer.receipts)
  @JoinColumn({ name: 'farmer_id' })
  farmer: Farmer;

  @ManyToOne(() => Warehouse)
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: Warehouse;

  @ManyToOne(() => GradeTier)
  @JoinColumn({ name: 'grade_tier_id' })
  gradeTier: GradeTier;

  @ManyToOne(() => CropType)
  @JoinColumn({ name: 'crop_type_id' })
  cropType: CropType;

  @OneToMany(() => FinancialLedger, ledger => ledger.receipt)
  ledgerEntries: FinancialLedger[];

  @OneToMany(() => MomoTransaction, txn => txn.receipt)
  momoTransactions: MomoTransaction[];
}
