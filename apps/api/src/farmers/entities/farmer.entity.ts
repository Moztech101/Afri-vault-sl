import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('farmers')
export class Farmer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'full_name', nullable: true })
  full_name: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  pin: string;

  @Column({ nullable: true })
  location: string;

  @Column({ name: 'farm_size', nullable: true })
  farm_size: string;

  @Column({ name: 'id_number', nullable: true })
  id_number: string;

  @Column({ name: 'photo_url', nullable: true })
  photo_url: string;

  @Column({ name: 'id_photo_url', nullable: true })
  id_photo_url: string;

  @Column({ default: 'active', nullable: true })
  status: string;

  @CreateDateColumn({ name: 'created_at', nullable: true })
  created_at: Date;
}
