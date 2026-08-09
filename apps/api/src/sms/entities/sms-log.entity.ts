import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('sms_logs')
export class SmsLog {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'farmer_id' }) farmerId: string;
  @Column({ name: 'phone_number' }) phoneNumber: string;
  @Column({ name: 'message', type: 'text' }) message: string;
  @Column({ name: 'status', default: 'pending' }) status: string;
  @Column({ name: 'sent_at', nullable: true }) sentAt: Date;
  @Column({ name: 'error_message', type: 'text', nullable: true }) errorMessage: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}
