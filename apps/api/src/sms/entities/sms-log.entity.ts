import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('sms_logs')
export class SmsLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'farmer_id', nullable: true })
  farmer_id: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ default: 'pending', nullable: true })
  status: string;

  @Column({ name: 'provider_response', type: 'text', nullable: true })
  provider_response: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
