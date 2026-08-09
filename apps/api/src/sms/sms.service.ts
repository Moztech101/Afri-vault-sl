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

    // Step 2: Check credentials
    const username = process.env.AT_USERNAME || 'sandbox';
    const apiKey = process.env.AT_API_KEY;

    if (!apiKey || apiKey.length < 10) {
      await this.repo.query(
        `UPDATE sms_logs SET status = 'simulated', error_message = $1 WHERE id = $2`,
        ['AT_API_KEY not set', logId]
      );
      return { success: true, message: 'Simulated' };
    }

    // Step 3: Try LIVE API endpoint (sandbox username works on live endpoint too)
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
      
      // Log the raw response for debugging
      await this.repo.query(
        `UPDATE sms_logs SET error_message = $1 WHERE id = $2`,
        [`Raw: ${responseText.substring(0, 300)}`, logId]
      );

      let result: any = {};
      try {
        result = JSON.parse(responseText);
      } catch (e) {
        await this.repo.query(
          `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
          [`Not JSON: ${responseText.substring(0, 200)}`, logId]
        );
        return { success: false, error: responseText.substring(0, 100) };
      }

      if (result.SMSMessageData && result.SMSMessageData.Recipients) {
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
            [`AT: ${recipient.status}`, logId]
          );
          return { success: false, error: recipient.status };
        }
      } else {
        const err = result.message || JSON.stringify(result);
        await this.repo.query(
          `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
          [`AT Error: ${err}`, logId]
        );
        return { success: false, error: err };
      }
    } catch (error: any) {
      await this.repo.query(
        `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
        [`Exception: ${error.message}`, logId]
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
