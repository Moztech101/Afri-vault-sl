import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SmsLog } from './entities/sms-log.entity';
import { Farmer } from '../farmers/entities/farmer.entity';

@Injectable()
export class SmsService {
  constructor(
    @InjectRepository(SmsLog)
    private readonly repo: Repository<SmsLog>,
    @InjectRepository(Farmer)
    private readonly farmerRepo: Repository<Farmer>,
  ) {}

  async sendSms(phone: string, message: string, farmerId?: string) {
    const result = await this.repo.query(
      `INSERT INTO sms_logs (farmer_id, phone, message, status) VALUES ($1, $2, $3, 'sent') RETURNING *`,
      [farmerId || null, phone, message]
    );
    console.log(`SMS to ${phone}: ${message}`);
    return { success: true, messageId: result[0]?.id || 'placeholder' };
  }

  async sendToFarmer(farmerId: string, message: string) {
    const result = await this.farmerRepo.query(
      `SELECT phone, full_name FROM farmers WHERE id = $1`,
      [farmerId]
    );
    const farmer = result[0];
    if (!farmer || !farmer.phone) {
      return { success: false, error: 'Farmer phone not found' };
    }
    return this.sendSms(farmer.phone, message, farmerId);
  }

  async getAllLogs() {
    return this.repo.query(`
      SELECT sl.*, f.full_name as farmer_name
      FROM sms_logs sl
      LEFT JOIN farmers f ON sl.farmer_id = f.id::text
      ORDER BY sl.created_at DESC
    `);
  }

  async getLogsByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT * FROM sms_logs WHERE farmer_id = $1 ORDER BY created_at DESC`,
      [farmerId]
    );
  }

  async createLog(dto: any) {
    const result = await this.repo.query(
      `INSERT INTO sms_logs (farmer_id, phone, message, status) VALUES ($1, $2, $3, $4) RETURNING *`,
      [dto.farmerId || null, dto.phone || null, dto.message, dto.status || 'pending']
    );
    return result[0];
  }
}
