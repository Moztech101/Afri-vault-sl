import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SmsLog } from './entities/sms-log.entity';

@Injectable()
export class SmsService {
  constructor(@InjectRepository(SmsLog) private readonly repo: Repository<SmsLog>) {}

  async sendSms(farmerId: string, phoneNumber: string, message: string) {
    // Step 1: Insert the SMS log using raw SQL to get the ID back
    const insertResult = await this.repo.query(
      `INSERT INTO sms_logs (farmer_id, phone_number, message, status) 
       VALUES ($1, $2, $3, 'pending') RETURNING id`,
      [farmerId, phoneNumber, message]
    );
    const logId = insertResult[0].id;

    // Step 2: Try to send (placeholder for real SMS API)
    try {
      // TODO: Replace with real SMS API call when you get Africa's Talking or Twilio keys
      
      // For now, mark as "simulated"
      await this.repo.query(
        `UPDATE sms_logs SET status = 'simulated', sent_at = NOW() WHERE id = $1`,
        [logId]
      );
      
      return { success: true, message: 'SMS logged (simulated - add API key for real sending)' };
    } catch (error: any) {
      await this.repo.query(
        `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
        [error.message, logId]
      );
      return { success: false, error: error.message };
    }
  }

  async getLogsByFarmer(farmerId: string) {
    return this.repo.query(
      `SELECT * FROM sms_logs WHERE farmer_id = $1 ORDER BY created_at DESC`,
      [farmerId]
    );
  }

  async getAllLogs() {
    return this.repo.query(`SELECT * FROM sms_logs ORDER BY created_at DESC LIMIT 100`);
  }
}
