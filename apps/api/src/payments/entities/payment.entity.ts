import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'farmer_id', nullable: true })
  farmer_id: string;

  @Column({ name: 'receipt_id', nullable: true })
  receipt_id: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  amount: number;

  @Column({ name: 'payment_method', nullable: true })
  payment_method: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ default: 'completed', nullable: true })
  status: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
