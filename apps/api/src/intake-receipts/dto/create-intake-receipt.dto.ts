
export class CreateIntakeReceiptDto {
  farmerId: string;
  warehouseId: string;
  cropType: string;
  variety?: string;
  grade?: string;
  bagsCount: number;
  grossWeightKg: number;
  tareWeightKg?: number;
  moistureContent?: number;
  pricePerKg: number;
  advanceAmount?: number;
  qualityNotes?: string;
}
