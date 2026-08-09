import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SmsLog } from './entities/sms-log.entity';

@Injectable()
export class SmsService {
  constructor(@InjectRepository(SmsLog) private readonly repo: Repository<SmsLog>) {}

  async sendSms(farmerId: string, phoneNumber: string, message: string) {
    // Step 1: Log the SMS
    const insertResult = await this.repo.query(
      `INSERT INTO sms_logs (farmer_id, phone_number, message, status) 
       VALUES ($1, $2, $3, 'pending') RETURNING id`,
      [farmerId, phoneNumber, message]
    );
    const logId = insertResult[0].id;

    // Step 2: Send via Africa's Talking
    try {
      const username = process.env.AT_USERNAME || 'sandbox';
      const apiKey = process.env.AT_API_KEY;
      
      if (!apiKey || apiKey === 'your_api_key_here') {
        // No API key configured - simulate
        await this.repo.query(
          `UPDATE sms_logs SET status = 'simulated', sent_at = NOW() WHERE id = $1`,
          [logId]
        );
        return { success: true, message: 'SMS simulated (add AT_API_KEY to Render for real sending)' };
      }

      // Real Africa's Talking API call
      const response = await fetch('https://api.africastalking.com/version1/messaging', {
        method: 'POST',
        headers: {
          'apiKey': apiKey,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
        },
        body: new URLSearchParams({
          username: username,
          to: phoneNumber,
          message: message,
          from: 'AgriVault',
        }).toString(),
      });

      const result = await response.json();
      
      if (response.ok && result.SMSMessageData && result.SMSMessageData.Recipients && result.SMSMessageData.Recipients.length > 0) {
        const recipient = result.SMSMessageData.Recipients[0];
        if (recipient.status === 'Success') {
          await this.repo.query(
            `UPDATE sms_logs SET status = 'sent', sent_at = NOW() WHERE id = $1`,
            [logId]
          );
          return { success: true, message: 'SMS sent successfully!' };
        } else {
          await this.repo.query(
            `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
            [recipient.status, logId]
          );
          return { success: false, error: recipient.status };
        }
      } else {
        throw new Error(result.message || 'Unknown error');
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
