import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('input_financing')
export class InputFinancing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'farmer_id', nullable: true })
  farmerId: string;

  @Column({ name: 'input_type', nullable: true })
  inputType: string;

  @Column({ name: 'input_name', nullable: true })
  inputName: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  quantity: number;

  @Column({ nullable: true })
  unit: string;

  @Column({ name: 'cost_price', type: 'decimal', precision: 12, scale: 2, nullable: true })
  costPrice: number;

  @Column({ name: 'markup_percent', type: 'decimal', precision: 5, scale: 2, default: 15.00, nullable: true })
  markupPercent: number;

  @Column({ name: 'total_repayment', type: 'decimal', precision: 12, scale: 2, nullable: true })
  totalRepayment: number;

  @Column({ name: 'amount_repaid', type: 'decimal', precision: 12, scale: 2, default: 0, nullable: true })
  amountRepaid: number;

  @Column({ name: 'balance_remaining', type: 'decimal', precision: 12, scale: 2, nullable: true })
  balanceRemaining: number;

  @Column({ default: 'active', nullable: true })
  status: string;

  @Column({ name: 'receipt_id', nullable: true })
  receiptId: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  createdAt: Date;
}
