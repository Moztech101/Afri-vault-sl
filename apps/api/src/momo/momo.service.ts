import { Injectable } from '@nestjs/common';

@Injectable()
export class MomoService {
  getStatus() {
    return {
      status: 'SCAFFOLD',
      message: 'MoMo integration is ready but requires API credentials from Orange Money or Afrimoney.',
      required: [
        'Merchant ID from telecom provider',
        'API Key / Secret',
        'Business registration with Orange SL or Africell',
        'Callback URL configured',
      ],
      providers: {
        orange_money_sl: 'https://developer.orange.com/sl',
        afrimoney: 'Contact Africell Sierra Leone business team',
      },
    };
  }

  async disburse(data: any) {
    // SCAFFOLD: In production, this calls Orange Money or Afrimoney API
    // Example flow:
    // 1. POST to Orange Money disbursement endpoint
    // 2. Receive transaction reference
    // 3. Poll for status
    // 4. Update farmer balance in database

    return {
      success: true,
      mode: 'SIMULATION',
      message: 'This is a simulated disbursement. No real money was sent.',
      transaction_id: `MOMO-${Date.now()}`,
      recipient: data.phone_number,
      amount: data.amount,
      currency: 'SLL',
      status: 'SIMULATED_SUCCESS',
      note: 'To enable real payouts, obtain API credentials from Orange Money SL or Afrimoney.',
    };
  }

  async verifyPayment(data: any) {
    return {
      success: true,
      mode: 'SIMULATION',
      transaction_id: data.transaction_id,
      status: 'VERIFIED',
      message: 'Payment verification simulated.',
    };
  }
}
