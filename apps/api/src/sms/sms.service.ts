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

    // Step 2: Check if API credentials are configured
    const username = process.env.AT_USERNAME || 'sandbox';
    const apiKey = process.env.AT_API_KEY;

    if (!apiKey || apiKey === 'your_api_key_here' || apiKey.length < 10) {
      await this.repo.query(
        `UPDATE sms_logs SET status = 'simulated', error_message = $1 WHERE id = $2`,
        ['AT_API_KEY not configured on Render', logId]
      );
      return { success: true, message: 'SMS simulated (configure AT_API_KEY on Render)' };
    }

    // Step 3: Try to send via Africa's Talking
    try {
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
        }).toString(),
      });

      const responseText = await response.text();
      let result: any = {};
      
      try {
        result = JSON.parse(responseText);
      } catch (e) {
        // API returned HTML error page
        await this.repo.query(
          `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
          [`API Error: ${responseText.substring(0, 200)}`, logId]
        );
        return { success: false, error: `API returned non-JSON: ${responseText.substring(0, 100)}` };
      }

      if (response.ok && result.SMSMessageData && result.SMSMessageData.Recipients && result.SMSMessageData.Recipients.length > 0) {
        const recipient = result.SMSMessageData.Recipients[0];
        if (recipient.status === 'Success') {
          await this.repo.query(
            `UPDATE sms_logs SET status = 'sent', sent_at = NOW() WHERE id = $1`,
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
        const errorMsg = result.message || result.error || 'Unknown API error';
        await this.repo.query(
          `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
          [errorMsg, logId]
        );
        return { success: false, error: errorMsg };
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
