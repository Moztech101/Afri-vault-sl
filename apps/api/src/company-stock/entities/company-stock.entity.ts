import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('company_stock')
export class CompanyStock {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'crop_type', nullable: true })
  crop_type: string;

  @Column({ nullable: true })
  variety: string;

  @Column({ name: 'net_weight_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  netWeightKg: number;

  @Column({ name: 'purchase_price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  purchasePricePerKg: number;

  @Column({ name: 'selling_price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  sellingPricePerKg: number;

  @Column({ name: 'total_purchase_cost', type: 'decimal', precision: 12, scale: 2, nullable: true })
  totalPurchaseCost: number;

  @Column({ default: 'in_stock', nullable: true })
  status: string;

  @Column({ name: 'buyer_id', nullable: true })
  buyer_id: string;

  @Column({ name: 'sale_date', nullable: true })
  sale_date: Date;

  @Column({ name: 'warehouse_id', nullable: true })
  warehouse_id: string;

  @Column({ name: 'receipt_id', nullable: true })
  receipt_id: string;

  @Column({ name: 'product_image', type: 'text', nullable: true })
  product_image: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
