import { ApiProperty } from '@nestjs/swagger';

export class CreateIntakeDto {
  @ApiProperty({ example: 'RCP-2026-000001', description: 'Receipt number' })
  receipt_number: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', description: 'Farmer UUID' })
  farmer_id: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440001', description: 'Warehouse UUID' })
  warehouse_id: string;

  @ApiProperty({ example: 'RICE', description: 'Crop type code' })
  crop_type_code: string;

  @ApiProperty({ example: 1500.00, description: 'Gross weight in kg' })
  gross_weight_kg: number;

  @ApiProperty({ example: 1480.50, description: 'Net weight in kg' })
  net_weight_kg: number;

  @ApiProperty({ example: 3701.25, description: 'Gross value' })
  gross_value: number;

  @ApiProperty({ example: 1850.62, description: 'Advance amount paid' })
  advance_amount: number;

  @ApiProperty({ example: 1850.63, description: 'Balance remaining' })
  balance_amount: number;

  @ApiProperty({ example: 'Grade A', description: 'Quality grade' })
  grade_name: string;

  @ApiProperty({ example: 'STORED', description: 'Status' })
  status: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440002', description: 'Agent UUID' })
  agent_id: string;
}
