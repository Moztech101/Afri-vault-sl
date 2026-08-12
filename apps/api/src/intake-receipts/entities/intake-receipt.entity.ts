import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('intake_receipts')
export class IntakeReceipt {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'farmer_id' }) farmerId: string;
  @Column({ name: 'warehouse_id' }) warehouseId: string;
  @Column({ name: 'crop_type' }) cropType: string;
  @Column({ name: 'variety', nullable: true }) variety: string;
  @Column({ name: 'grade', nullable: true }) grade: string;
  @Column({ name: 'bags_count' }) bagsCount: number;
  @Column({ name: 'gross_weight_kg', type: 'decimal', precision: 10, scale: 2 }) grossWeightKg: number;
  @Column({ name: 'tare_weight_kg', type: 'decimal', precision: 10, scale: 2, nullable: true }) tareWeightKg: number;
  @Column({ name: 'net_weight_kg', type: 'decimal', precision: 10, scale: 2 }) netWeightKg: number;
  @Column({ name: 'moisture_content', type: 'decimal', precision: 5, scale: 2, nullable: true }) moistureContent: number;
  @Column({ name: 'price_per_kg', type: 'decimal', precision: 10, scale: 2 }) pricePerKg: number;
  @Column({ name: 'gross_value', type: 'decimal', precision: 12, scale: 2 }) grossValue: number;
  @Column({ name: 'advance_amount', type: 'decimal', precision: 12, scale: 2, nullable: true }) advanceAmount: number;
  @Column({ name: 'balance_amount', type: 'decimal', precision: 12, scale: 2, nullable: true }) balanceAmount: number;
  @Column({ name: 'receipt_number', unique: true }) receiptNumber: string;
  @Column({ name: 'quality_notes', type: 'text', nullable: true }) qualityNotes: string;
  @Column({ name: 'created_by', nullable: true }) createdBy: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @Column({ name: 'qr_code_url', nullable: true }) qrCodeUrl: string;
  // ✅ NEW: Array of base64 crop images for grading evidence
  @Column({ name: 'crop_images', type: 'text', array: true, nullable: true })
  cropImages: string[];
}
