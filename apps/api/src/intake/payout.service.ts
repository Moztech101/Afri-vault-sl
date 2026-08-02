import { Injectable, BadRequestException } from '@nestjs/common';

export interface PayoutInput {
  numBags: number;
  weightPerBagKg: number;
  marketPricePerKg: number;
  gradeMultiplier: number;
  priorInputCosts: number;
  outstandingFees: number;
  advanceRatePct: number;
}

export interface PayoutResult {
  totalWeightKg: number;
  grossValue: number;
  deductions: number;
  netValue: number;
  advanceAmount: number;
  balanceAmount: number;
}

@Injectable()
export class PayoutService {
  calculatePayout(input: PayoutInput): PayoutResult {
    const totalWeightKg = input.numBags * input.weightPerBagKg;
    const grossValue = totalWeightKg * input.marketPricePerKg * input.gradeMultiplier;
    const deductions = input.priorInputCosts + input.outstandingFees;
    const netValue = Math.max(0, grossValue - deductions);
    const advanceAmount = Math.round(netValue * (input.advanceRatePct / 100));
    const balanceAmount = Math.round(netValue - advanceAmount);

    return {
      totalWeightKg: parseFloat(totalWeightKg.toFixed(2)),
      grossValue: Math.round(grossValue),
      deductions: Math.round(deductions),
      netValue: Math.round(netValue),
      advanceAmount,
      balanceAmount,
    };
  }

  validatePayout(payout: PayoutResult): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (payout.netValue < 10000) errors.push('Net value must be at least Le 10,000');
    if (payout.totalWeightKg <= 0) errors.push('Total weight must be greater than 0');
    if (payout.advanceAmount < 0) errors.push('Advance amount cannot be negative');
    return { valid: errors.length === 0, errors };
  }
}
