import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('buyers')
export class Buyer {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'company_name' }) companyName: string;
  @Column({ name: 'contact_person', nullable: true }) contactPerson: string;
  @Column({ nullable: true }) phone: string;
  @Column({ nullable: true }) email: string;
  @Column({ name: 'buyer_type', nullable: true }) buyerType: string;
  @Column({ nullable: true }) location: string;
  @Column({ name: 'crops_interested', nullable: true }) cropsInterested: string;
  @Column({ default: 'active' }) status: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}
