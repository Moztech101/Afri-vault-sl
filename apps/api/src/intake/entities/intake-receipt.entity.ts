import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('intake_receipts')
export class IntakeReceipt {
  @PrimaryGeneratedColumn('uuid')
  uuid: string;

  @Column({ unique: true })
  receipt_number: string;

  @Column()
  farmer_id: string;

  @Column()
  warehouse_id: string;

  @Column()
  crop_type_code: string;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  gross_weight_kg: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  net_weight_kg: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  gross_value: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  advance_amount: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  balance_amount: number;

  @Column()
  grade_name: string;

  @Column({ default: 'STORED' })
  status: string;

  @Column()
  agent_id: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
