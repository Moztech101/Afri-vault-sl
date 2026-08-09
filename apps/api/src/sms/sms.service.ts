import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SmsLog } from './entities/sms-log.entity';

@Injectable()
export class SmsService {
  constructor(@InjectRepository(SmsLog) private readonly repo: Repository<SmsLog>) {}

  async sendSms(farmerId: string, phoneNumber: string, message: string) {
    // Step 1: Log the SMS
    const log = this.repo.create({
      farmerId,
      phoneNumber,
      message,
      status: 'pending',
    } as any);
    await this.repo.save(log);

    // Step 2: Try to send (placeholder for real SMS API)
    // When you get Africa's Talking or Twilio API keys, replace this section:
    try {
      // TODO: Replace with real SMS API call
      // Example with Africa's Talking:
      // await this.sendViaAfricasTalking(phoneNumber, message);
      
      // For now, mark as "simulated" (ready for real API)
      await this.repo.query(
        `UPDATE sms_logs SET status = 'simulated', sent_at = NOW() WHERE id = $1`,
        [log.id]
      );
      
      return { success: true, message: 'SMS logged (simulated - add API key for real sending)' };
    } catch (error: any) {
      await this.repo.query(
        `UPDATE sms_logs SET status = 'failed', error_message = $1 WHERE id = $2`,
        [error.message, log.id]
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

  // When ready, uncomment and configure:
  /*
  private async sendViaAfricasTalking(phone: string, message: string) {
    const username = process.env.AT_USERNAME;
    const apiKey = process.env.AT_API_KEY;
    // Africa's Talking API call here
  }
  */
}
