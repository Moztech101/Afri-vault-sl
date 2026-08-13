import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'farmer_id' })
  farmerId: string;

  @Column({ name: 'receipt_id', nullable: true })
  receiptId: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ name: 'payment_method', nullable: true })
  paymentMethod: string;

  @Column({ nullable: true })
  notes: string;

  @Column({ default: 'completed' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
