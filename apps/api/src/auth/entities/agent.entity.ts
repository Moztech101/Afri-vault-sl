import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('agents')
export class Agent {
  @PrimaryGeneratedColumn('uuid')
  agent_id: string;

  @Column({ type: 'varchar', length: 32, unique: true })
  agent_code: string;

  @Column({ type: 'varchar', length: 128 })
  full_name: string;

  @Column({ type: 'varchar', length: 20 })
  phone_number: string;

  @Column({ type: 'varchar', length: 128, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  national_id: string;

  @Column({ type: 'varchar', length: 32, default: 'field_agent' })
  role: string;

  @Column({ type: 'text', nullable: true })
  pin_hash: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'simple-array', nullable: true })
  assigned_districts: number[];

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
