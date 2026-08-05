import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('farmers')
export class Farmer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  first_name: string;

  @Column()
  last_name: string;

  @Column({ unique: true })
  national_id: string;

  @Column()
  phone_number: string;

  @Column()
  district: string;

  @Column()
  chiefdom: string;

  @Column()
  village: string;

  @Column({ type: 'text', nullable: true })
  gps_coordinates: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
