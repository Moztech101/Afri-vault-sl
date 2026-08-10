import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('admins')
export class Admin {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) username: string;
  @Column() password: string;
  @Column({ default: 'staff' }) role: string;
  @Column({ name: 'full_name', nullable: true }) fullName: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}
