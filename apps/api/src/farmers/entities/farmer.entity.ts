
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('farmers')
export class Farmer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'full_name', nullable: true })
  fullName: string;

  @Column()
  phone: string;

  @Column({ nullable: true })
  location: string;

  @Column({ name: 'farm_size', nullable: true })
  farmSize: string;

  @Column({ name: 'id_number', nullable: true })
  idNumber: string;

  // ✅ NEW: Farmer profile photo (base64 or URL)
  @Column({ name: 'photo_url', nullable: true })
  photoUrl: string;

  // ✅ NEW: ID card photo (base64 or URL)
  @Column({ name: 'id_photo_url', nullable: true })
  idPhotoUrl: string;

  @Column({ default: 'active' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
