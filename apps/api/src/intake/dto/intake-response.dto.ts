import { ApiProperty } from '@nestjs/swagger';

class FarmerDto {
  @ApiProperty() farmer_id: string;
  @ApiProperty() full_name: string;
  @ApiProperty() phone_number: string;
}

class GradeTierDto {
  @ApiProperty() tier_code: string;
  @ApiProperty() tier_name: string;
  @ApiProperty() price_multiplier: number;
}

class QualityDto {
  @ApiProperty() moisture_pct: number;
  @ApiProperty() broken_grains_pct: number;
  @ApiProperty() foreign_matter_pct: number;
}

class ProduceDto {
  @ApiProperty() crop_type: string;
  @ApiProperty() total_weight_kg: number;
  @ApiProperty() num_bags: number;
  @ApiProperty({ type: GradeTierDto, required: false }) grade_tier?: GradeTierDto;
  @ApiProperty() quality: QualityDto;
}

class FinancialDto {
  @ApiProperty() market_price_per_kg: number;
  @ApiProperty() gross_value: number;
  @ApiProperty() prior_input_costs: number;
  @ApiProperty() outstanding_fees: number;
  @ApiProperty() net_value: number;
  @ApiProperty() advance_rate_pct: number;
  @ApiProperty() advance_amount: number;
  @ApiProperty() balance_amount: number;
}

class WarehouseDto {
  @ApiProperty() warehouse_id: string;
  @ApiProperty() facility_name: string;
}

export class IntakeResponseDto {
  @ApiProperty() receipt_id: string;
  @ApiProperty() receipt_number: string;
  @ApiProperty() status: string;
  @ApiProperty() farmer: FarmerDto;
  @ApiProperty() produce: ProduceDto;
  @ApiProperty() financial: FinancialDto;
  @ApiProperty() warehouse: WarehouseDto;
  @ApiProperty() created_at: Date;
}
