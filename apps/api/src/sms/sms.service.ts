import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SmsLog } from './entities/sms-log.entity';

// Dynamic import for Africa's Talking
let africasTalking: any = null;

@Injectable()
export class SmsService {
  constructor(@InjectRepository(SmsLog) private readonly repo: Repository<SmsLog>) {}

  private getAT() {
    if (!africasTalking) {
      try {
        const AT = require('africastalking');
        africasTalking = AT({
          apiKey: process.env.AT_API_KEY,
          username: process.env.AT_USERNAME || 'sandbox',
        });
      } catch (e) {
        console.log('Africa\'s Talking SDK not available:', e.message);
        return null;
      }
    }
    return africasTalking;
  }

  async sendSms(farmerId: string, phoneNumber: string, message: string) {
    // Step 1: Log the SMS
    const insertResult = await this.repo.query(
      `INSERT INTO sms_logs (farmer_id, phone_number, message, status) 
       VALUES ($1, $2, $3, 'pending') RETURNING id`,
      [farmerId, phoneNumber, message]
    );
    const logId = insertResult[0].id;

    // Step 2: Check credentials
    const apiKey = process.env.AT_API_KEY;
    if (!apiKey || apiKey.length < 10) {
      await this.repo.query(
        `UPDATE sms_logs SET status = 'simulated', error_message = $1 WHERE id = $2`,
        ['AT_API_KEY not set', logId]
      );
      return { success: true, message: 'Simulated (no API key)' };
    }

    // Step 3: Try sending via Africa's Talking SDK
    const at = this.getAT();
    if (!at) {
      await this.repo.query(
        `UPDATE sms_logs SET status = 'simulated', error_message = $1 WHERE id = $2`,
        ['Africa\'s Talking SDK not available', logId]
      );
      return { success: true, message: 'Simulated (SDK not available)' };
    }

    try {
      const sms = at.SMS;
      const result = await sms.send({
        to: [phoneNumber],
        message: message,
        from: 'AgriVault',
      });

      if (result && result.SMSMessageData && result.SMSMessageData.Recipients) {
        const recipient = result.SMSMessageData.Recipients[0];
        if (recipient.status === 'Success') {
          await this.repo.query(
            `UPDATE sms_logs SET status = 'sent', sent_at = NOW(), error_message = NULL WHERE id = $1`,
            [logId]
          );
          return { success: true, message: 'SMS sent!' };
        } else {
          await this.repo.query(
            `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
            [recipient.status, logId]
          );
          return { success: false, error: recipient.status };
        }
      } else {
        await this.repo.query(
          `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
          [JSON.stringify(result), logId]
        );
        return { success: false, error: JSON.stringify(result) };
      }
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
