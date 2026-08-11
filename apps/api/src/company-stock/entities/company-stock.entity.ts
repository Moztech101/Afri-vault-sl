import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('company_stock')
export class CompanyStock {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'receipt_id', nullable: true }) receiptId: string;
  @Column({ name: 'farmer_id', nullable: true }) farmerId: string;
  @Column({ name: 'crop_type' }) cropType: string;
  @Column({ nullable: true }) variety: string;
  @Column({ name: 'net_weight_kg', type: 'decimal', precision: 10, scale: 2 }) netWeightKg: number;
  @Column({ name: 'purchase_price_per_kg', type: 'decimal', precision: 10, scale: 2 }) purchasePricePerKg: number;
  @Column({ name: 'total_purchase_cost', type: 'decimal', precision: 12, scale: 2 }) totalPurchaseCost: number;
  @Column({ name: 'selling_price_per_kg', type: 'decimal', precision: 10, scale: 2, nullable: true }) sellingPricePerKg: number;
  @Column({ name: 'total_selling_value', type: 'decimal', precision: 12, scale: 2, nullable: true }) totalSellingValue: number;
  @Column({ name: 'buyer_id', nullable: true }) buyerId: string;
  @Column({ default: 'in_stock' }) status: string;
  @Column({ name: 'profit_loss', type: 'decimal', precision: 12, scale: 2, nullable: true }) profitLoss: number;
  @Column({ name: 'profit_margin_percent', type: 'decimal', precision: 5, scale: 2, nullable: true }) profitMarginPercent: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}
