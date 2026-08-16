import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('buyer_purchases')
export class BuyerPurchase {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'buyer_account_id', nullable: true })
  buyer_account_id: string;

  @Column({ name: 'stock_id', nullable: true })
  stock_id: string;

  @Column({ name: 'crop_type', nullable: true })
  crop_type: string;

  @Column({ nullable: true })
  variety: string;

  @Column({ name: 'quantity_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  quantity_kg: number;

  @Column({ name: 'price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  price_per_kg: number;

  @Column({ name: 'subtotal', type: 'decimal', precision: 12, scale: 2, nullable: true })
  subtotal: number;

  @Column({ name: 'commission_percent', type: 'decimal', precision: 5, scale: 2, default: 5.00, nullable: true })
  commission_percent: number;

  @Column({ name: 'commission_amount', type: 'decimal', precision: 12, scale: 2, nullable: true })
  commission_amount: number;

  @Column({ name: 'total_paid', type: 'decimal', precision: 12, scale: 2, nullable: true })
  total_paid: number;

  @Column({ name: 'receipt_number', nullable: true })
  receipt_number: string;

  @Column({ default: 'completed', nullable: true })
  status: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
