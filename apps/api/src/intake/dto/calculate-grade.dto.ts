export class CalculateGradeDto {
  moisture_percent: number;
  broken_grains_percent: number;
  foreign_matter_percent: number;
  chalky_grains_percent: number;
  immature_grains_percent: number;
}

export class GradeResultDto {
  grade: 'Grade A' | 'Grade B' | 'Grade C' | 'Rejected';
  price_per_kg: number;
  moisture_percent: number;
  broken_grains_percent: number;
  foreign_matter_percent: number;
  chalky_grains_percent: number;
  immature_grains_percent: number;
  notes: string[];
}
