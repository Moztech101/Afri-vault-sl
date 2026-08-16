import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('buyers')
export class Buyer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'company_name', nullable: true })
  company_name: string;

  @Column({ name: 'contact_person', nullable: true })
  contact_person: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  email: string;

  @Column({ name: 'buyer_type', nullable: true })
  buyer_type: string;

  @Column({ nullable: true })
  location: string;

  @Column({ default: 'active', nullable: true })
  status: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
