import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('farmers')
export class Farmer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'first_name' })
  firstName: string;

  @Column({ name: 'last_name' })
  lastName: string;

  @Column({ name: 'national_id', unique: true })
  nationalId: string;

  @Column({ name: 'phone_number', unique: true })
  phoneNumber: string;

  @Column({ name: 'email', nullable: true })
  email: string;

  @Column({ name: 'district' })
  district: string;

  @Column({ name: 'chiefdom' })
  chiefdom: string;

  @Column({ name: 'village' })
  village: string;

  @Column({ name: 'pin', nullable: true })
  pin: string;

  @Column({ name: 'id_card_image', type: 'text', nullable: true })
  idCardImage: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
