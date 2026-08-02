import { IsUUID, IsString, IsNumber, IsOptional, IsArray, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class QualityMetricsDto {
  @ApiProperty({ example: 13.5 })
  @IsNumber()
  @Min(0) @Max(100)
  moisture_pct: number;

  @ApiProperty({ example: 4.0 })
  @IsNumber()
  @Min(0) @Max(100)
  broken_grains_pct: number = 0;

  @ApiProperty({ example: 0.3 })
  @IsNumber()
  @Min(0) @Max(100)
  foreign_matter_pct: number = 0;
}

export class CreateIntakeDto {
  @ApiProperty()
  @IsUUID()
  farmer_id: string;

  @ApiProperty()
  @IsUUID()
  warehouse_id: string;

  @ApiProperty()
  @IsNumber()
  crop_type_id: number;

  @ApiProperty()
  @IsString()
  crop_type_code: string;

  @ApiProperty()
  @ValidateNested()
  @Type(() => QualityMetricsDto)
  quality: QualityMetricsDto;

  @ApiProperty()
  @IsNumber() @Min(1)
  num_bags: number;

  @ApiProperty()
  @IsNumber() @Min(1)
  weight_per_bag_kg: number;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  packaging_condition?: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  visible_defects?: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsArray() @IsString({ each: true })
  photo_urls?: string[];

  @ApiProperty({ required: false })
  @IsOptional() @IsNumber()
  gps_latitude?: number;

  @ApiProperty({ required: false })
  @IsOptional() @IsNumber()
  gps_longitude?: number;

  @ApiProperty({ required: false })
  @IsOptional() @IsNumber()
  market_price_per_kg: number;

  @ApiProperty({ required: false, default: 65 })
  @IsOptional() @IsNumber() @Min(0) @Max(100)
  advance_rate_pct?: number;

  @ApiProperty({ required: false, default: 0 })
  @IsOptional() @IsNumber() @Min(0)
  prior_input_costs?: number;

  @ApiProperty({ required: false, default: 0 })
  @IsOptional() @IsNumber() @Min(0)
  outstanding_fees?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  quality_metadata?: Record<string, any>;

  @ApiProperty({ required: false })
  @IsOptional() @IsNumber()
  geofence_verified?: boolean;
}
