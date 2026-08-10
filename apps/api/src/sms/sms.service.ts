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

    // Step 2: Check Termii credentials
    const apiKey = process.env.TERMII_API_KEY;
    const senderId = process.env.TERMII_SENDER_ID || 'AgriVault';

    if (!apiKey || apiKey.length < 10) {
      await this.repo.query(
        `UPDATE sms_logs SET status = 'simulated', error_message = $1 WHERE id = $2`,
        ['TERMII_API_KEY not set', logId]
      );
      return { success: true, message: 'SMS simulated' };
    }

    // Step 3: Send via Termii API
    try {
      const cleanPhone = phoneNumber.replace('+', '').replace(/\s/g, '');
      // Shorten message if too long (Termii limit ~160 chars for single SMS)
      const shortMessage = message.length > 150 ? message.substring(0, 147) + '...' : message;

      const payload = {
        api_key: apiKey,
        to: cleanPhone,
        from: 'AgriVault', // Use name, not UUID
        sms: shortMessage,
        type: 'plain',
        channel: 'generic',
      };

      const response = await fetch('https://api.ng.termii.com/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok && result.message_id) {
        await this.repo.query(
          `UPDATE sms_logs SET status = 'sent', sent_at = NOW(), error_message = NULL WHERE id = $1`,
          [logId]
        );
        return { success: true, message: 'SMS sent via Termii!' };
      } else {
        const err = result.message || result.description || JSON.stringify(result);
        await this.repo.query(
          `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
          [`Termii: ${err}`, logId]
        );
        return { success: false, error: err };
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
