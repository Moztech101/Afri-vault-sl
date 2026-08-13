import { Injectable } from '@nestjs/common';

@Injectable()
export class SmsService {
  async sendSms(phone: string, message: string) {
    // Placeholder for Termii integration
    console.log(`SMS to ${phone}: ${message}`);
    return { success: true, messageId: 'placeholder' };
  }

  async sendToFarmer(farmerId: string, message: string, farmerRepo: any) {
    const result = await farmerRepo.query(
      `SELECT phone, full_name FROM farmers WHERE id = $1`,
      [farmerId]
    );
    const farmer = result[0];
    if (!farmer || !farmer.phone) {
      return { success: false, error: 'Farmer phone not found' };
    }
    return this.sendSms(farmer.phone, message);
  }
}
