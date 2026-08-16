import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('buyer_accounts')
export class BuyerAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'company_name', nullable: true })
  company_name: string;

  @Column({ name: 'contact_person', nullable: true })
  contact_person: string;

  @Column({ unique: true, nullable: true })
  phone: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  password: string;

  @Column({ name: 'buyer_type', default: 'trader', nullable: true })
  buyer_type: string;

  @Column({ nullable: true })
  location: string;

  @Column({ default: 'active', nullable: true })
  status: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
