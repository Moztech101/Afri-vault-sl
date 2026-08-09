export class CreatePaymentDto {
  farmerId: string;
  receiptId?: string;
  amountPaid: number;
  paymentMethod?: string;
  processedBy?: string;
  notes?: string;
}
