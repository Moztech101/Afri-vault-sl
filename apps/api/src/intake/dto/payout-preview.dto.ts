import { IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class QualityPreviewDto {
  @ApiProperty() @IsNumber() @Min(0) @Max(100) moisture_pct: number;
  @ApiProperty() @IsNumber() @Min(0) @Max(100) broken_grains_pct: number;
  @ApiProperty() @IsNumber() @Min(0) @Max(100) foreign_matter_pct: number;
}

export class PayoutPreviewDto {
  @ApiProperty() @IsString() crop_type_code: string;
  @ApiProperty() quality: QualityPreviewDto;
  @ApiProperty() @IsNumber() @Min(1) num_bags: number;
  @ApiProperty() @IsNumber() @Min(1) weight_per_bag_kg: number;
  @ApiProperty() @IsNumber() @Min(0) market_price_per_kg: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() @Min(0) @Max(100) advance_rate_pct?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() @Min(0) prior_input_costs?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() @Min(0) outstanding_fees?: number;
}
