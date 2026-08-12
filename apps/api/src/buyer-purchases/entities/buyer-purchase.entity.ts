import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('buyer_purchases')
export class BuyerPurchase {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'buyer_account_id' }) buyerAccountId: string;
  @Column({ name: 'stock_id', nullable: true }) stockId: string;
  @Column({ name: 'crop_type' }) cropType: string;
  @Column({ nullable: true }) variety: string;
  @Column({ name: 'quantity_kg', type: 'decimal', precision: 10, scale: 2 }) quantityKg: number;
  @Column({ name: 'price_per_kg', type: 'decimal', precision: 10, scale: 2 }) pricePerKg: number;
  @Column({ type: 'decimal', precision: 12, scale: 2 }) subtotal: number;
  @Column({ name: 'commission_percent', type: 'decimal', precision: 5, scale: 2, default: 5.00 }) commissionPercent: number;
  @Column({ name: 'commission_amount', type: 'decimal', precision: 12, scale: 2 }) commissionAmount: number;
  @Column({ name: 'total_paid', type: 'decimal', precision: 12, scale: 2 }) totalPaid: number;
  @Column({ name: 'receipt_number', nullable: true }) receiptNumber: string;
  @Column({ default: 'completed' }) status: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @Column({ name: 'paid_at', nullable: true }) paidAt: Date;
}
