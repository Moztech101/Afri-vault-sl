import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('districts')
export class District {
  @PrimaryGeneratedColumn('smallserial')
  district_id: number;

  @Column({ type: 'varchar', length: 64, unique: true })
  district_name: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  province: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
