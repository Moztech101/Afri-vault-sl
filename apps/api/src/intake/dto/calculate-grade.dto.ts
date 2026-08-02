import { IsString, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class QualityInputDto {
  @ApiProperty() @IsNumber() @Min(0) @Max(100) moisture_pct: number;
  @ApiProperty() @IsNumber() @Min(0) @Max(100) broken_grains_pct: number;
  @ApiProperty() @IsNumber() @Min(0) @Max(100) foreign_matter_pct: number;
}

export class CalculateGradeDto {
  @ApiProperty() @IsString() crop_type_code: string;
  @ApiProperty() quality: QualityInputDto;
}
