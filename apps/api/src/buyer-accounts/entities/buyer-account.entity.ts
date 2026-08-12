import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('buyer_accounts')
export class BuyerAccount {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'company_name' }) companyName: string;
  @Column({ name: 'contact_person', nullable: true }) contactPerson: string;
  @Column({ unique: true }) phone: string;
  @Column({ nullable: true }) email: string;
  @Column() password: string;
  @Column({ name: 'buyer_type', default: 'trader' }) buyerType: string;
  @Column({ nullable: true }) location: string;
  @Column({ default: 'active' }) status: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}
