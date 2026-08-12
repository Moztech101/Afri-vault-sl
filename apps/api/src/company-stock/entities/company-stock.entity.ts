import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('company_stock')
export class CompanyStock {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'crop_type' })
  cropType: string;

  @Column({ nullable: true })
  variety: string;

  @Column({ name: 'net_weight_kg', type: 'decimal', precision: 10, scale: 2 })
  netWeightKg: number;

  @Column({ name: 'purchase_price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  purchasePricePerKg: number;

  @Column({ name: 'selling_price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true })
  sellingPricePerKg: number;

  @Column({ name: 'total_purchase_cost', type: 'decimal', precision: 12, scale: 2, nullable: true })
  totalPurchaseCost: number;

  @Column({ default: 'in_stock' })
  status: string;

  @Column({ name: 'buyer_id', nullable: true })
  buyerId: string;

  @Column({ name: 'sale_date', nullable: true })
  saleDate: Date;

  @Column({ name: 'warehouse_id', nullable: true })
  warehouseId: string;

  @Column({ name: 'receipt_id', nullable: true })
  receiptId: string;

  @Column({ name: 'product_image', nullable: true })
  productImage: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
