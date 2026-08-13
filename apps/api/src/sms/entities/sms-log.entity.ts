import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('sms_logs')
export class SmsLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'farmer_id', nullable: true })
  farmerId: string;

  @Column({ nullable: true })
  phone: string;

  @Column()
  message: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ name: 'provider_response', nullable: true })
  providerResponse: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
