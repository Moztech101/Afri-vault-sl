import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'farmer_id' }) farmerId: string;
  @Column({ name: 'receipt_id', nullable: true }) receiptId: string;
  @Column({ name: 'amount_paid', type: 'decimal', precision: 12, scale: 2 }) amountPaid: number;
  @Column({ name: 'payment_method', default: 'Cash' }) paymentMethod: string;
  @Column({ name: 'processed_by', nullable: true }) processedBy: string;
  @Column({ name: 'notes', type: 'text', nullable: true }) notes: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}
