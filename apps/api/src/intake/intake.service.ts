import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { CalculateGradeDto, GradeResultDto } from './dto/calculate-grade.dto';

@Injectable()
export class IntakeService {
  constructor(
    @InjectRepository(IntakeReceipt)
    private intakeRepo: Repository<IntakeReceipt>,
  ) {}

  findAll() {
    return this.intakeRepo.find();
  }

  findOne(receipt_number: string) {
    return this.intakeRepo.findOne({ where: { receipt_number } });
  }

  create(data: any) {
    const receipt = this.intakeRepo.create(data);
    return this.intakeRepo.save(receipt);
  }

  calculateGrade(dto: CalculateGradeDto): GradeResultDto {
    const notes: string[] = [];
    let finalGrade: 'Grade A' | 'Grade B' | 'Grade C' | 'Rejected' = 'Grade A';

    // Moisture
    let moistureGrade: string;
    if (dto.moisture_percent <= 14) moistureGrade = 'A';
    else if (dto.moisture_percent <= 16) moistureGrade = 'B';
    else if (dto.moisture_percent <= 18) moistureGrade = 'C';
    else { moistureGrade = 'R'; notes.push(`Moisture ${dto.moisture_percent}% exceeds 18% limit`); }

    // Broken grains
    let brokenGrade: string;
    if (dto.broken_grains_percent <= 5) brokenGrade = 'A';
    else if (dto.broken_grains_percent <= 15) brokenGrade = 'B';
    else if (dto.broken_grains_percent <= 25) brokenGrade = 'C';
    else { brokenGrade = 'R'; notes.push(`Broken grains ${dto.broken_grains_percent}% exceeds 25% limit`); }

    // Foreign matter
    let foreignGrade: string;
    if (dto.foreign_matter_percent <= 0.5) foreignGrade = 'A';
    else if (dto.foreign_matter_percent <= 1) foreignGrade = 'B';
    else if (dto.foreign_matter_percent <= 2) foreignGrade = 'C';
    else { foreignGrade = 'R'; notes.push(`Foreign matter ${dto.foreign_matter_percent}% exceeds 2% limit`); }

    // Chalky grains
    let chalkyGrade: string;
    if (dto.chalky_grains_percent <= 10) chalkyGrade = 'A';
    else if (dto.chalky_grains_percent <= 20) chalkyGrade = 'B';
    else if (dto.chalky_grains_percent <= 30) chalkyGrade = 'C';
    else { chalkyGrade = 'R'; notes.push(`Chalky grains ${dto.chalky_grains_percent}% exceeds 30% limit`); }

    // Immature grains
    let immatureGrade: string;
    if (dto.immature_grains_percent <= 2) immatureGrade = 'A';
    else if (dto.immature_grains_percent <= 5) immatureGrade = 'B';
    else if (dto.immature_grains_percent <= 10) immatureGrade = 'C';
    else { immatureGrade = 'R'; notes.push(`Immature grains ${dto.immature_grains_percent}% exceeds 10% limit`); }

    // Final grade is the WORST (lowest) of all metrics
    const grades = [moistureGrade, brokenGrade, foreignGrade, chalkyGrade, immatureGrade];
    if (grades.includes('R')) finalGrade = 'Rejected';
    else if (grades.includes('C')) finalGrade = 'Grade C';
    else if (grades.includes('B')) finalGrade = 'Grade B';
    else finalGrade = 'Grade A';

    // SLL per kg pricing (example rates for Sierra Leone)
    const pricing: Record<string, number> = {
      'Grade A': 25.00,
      'Grade B': 18.50,
      'Grade C': 12.00,
      'Rejected': 0.00,
    };

    if (notes.length === 0) {
      notes.push('All quality metrics within acceptable range.');
    }

    return {
      grade: finalGrade,
      price_per_kg: pricing[finalGrade],
      moisture_percent: dto.moisture_percent,
      broken_grains_percent: dto.broken_grains_percent,
      foreign_matter_percent: dto.foreign_matter_percent,
      chalky_grains_percent: dto.chalky_grains_percent,
      immature_grains_percent: dto.immature_grains_percent,
      notes,
    };
  }
}
