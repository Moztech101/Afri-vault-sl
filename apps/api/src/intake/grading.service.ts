import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GradeTier } from './entities/grade-tier.entity';
import { CropType } from './entities/crop-type.entity';

export interface QualityMetrics {
  moisturePct: number;
  brokenGrainsPct: number;
  foreignMatterPct: number;
}

export interface GradeResult {
  tierId: number;
  tierCode: string;
  tierName: string;
  priceMultiplier: number;
  isRejected: boolean;
  requiresFlag: boolean;
  reason: string;
}

@Injectable()
export class GradingService {
  constructor(
    @InjectRepository(GradeTier)
    private gradeRepo: Repository<GradeTier>,
    @InjectRepository(CropType)
    private cropRepo: Repository<CropType>,
  ) {}

  async calculateGrade(cropTypeCode: string, metrics: QualityMetrics): Promise<GradeResult> {
    const crop = await this.cropRepo.findOne({ where: { crop_code: cropTypeCode } });
    if (!crop) throw new NotFoundException(`Crop type ${cropTypeCode} not found`);

    const tiers = await this.gradeRepo.find({
      where: { crop_type_id: crop.crop_type_id },
      order: { price_multiplier: 'DESC' },
    });

    // Check non-rejected tiers first
    for (const tier of tiers.filter(t => !t.is_rejected)) {
      const moistureOk = metrics.moisturePct >= tier.moisture_min && metrics.moisturePct <= tier.moisture_max;
      const brokenOk = metrics.brokenGrainsPct <= tier.broken_max;
      const foreignOk = metrics.foreignMatterPct <= tier.foreign_max;

      if (moistureOk && brokenOk && foreignOk) {
        return {
          tierId: tier.grade_tier_id,
          tierCode: tier.tier_code,
          tierName: tier.tier_name,
          priceMultiplier: parseFloat(tier.price_multiplier.toString()),
          isRejected: false,
          requiresFlag: tier.requires_flag,
          reason: `Meets ${tier.tier_name} thresholds`,
        };
      }
    }

    // Return rejected
    const rejected = tiers.find(t => t.is_rejected);
    return {
      tierId: rejected?.grade_tier_id || 0,
      tierCode: rejected?.tier_code || 'REJ',
      tierName: rejected?.tier_name || 'Rejected',
      priceMultiplier: 0,
      isRejected: true,
      requiresFlag: false,
      reason: 'Exceeds maximum quality thresholds',
    };
  }

  // Offline fallback for mobile sync
  calculateGradeOffline(cropTypeCode: string, metrics: QualityMetrics): GradeResult {
    if (cropTypeCode !== 'RICE') {
      return { tierId: 0, tierCode: 'B', tierName: 'Grade B', priceMultiplier: 0.85, isRejected: false, requiresFlag: false, reason: 'Default (offline)' };
    }

    if (metrics.moisturePct > 22 || metrics.brokenGrainsPct > 20 || metrics.foreignMatterPct > 5) {
      return { tierId: 0, tierCode: 'REJ', tierName: 'Rejected', priceMultiplier: 0, isRejected: true, requiresFlag: false, reason: 'Exceeds thresholds' };
    }
    if (metrics.moisturePct <= 14 && metrics.brokenGrainsPct <= 5 && metrics.foreignMatterPct <= 0.5) {
      return { tierId: 0, tierCode: 'A', tierName: 'Grade A (Premium)', priceMultiplier: 1.0, isRejected: false, requiresFlag: false, reason: 'Premium thresholds' };
    }
    if (metrics.moisturePct <= 18 && metrics.brokenGrainsPct <= 10 && metrics.foreignMatterPct <= 2.0) {
      return { tierId: 0, tierCode: 'B', tierName: 'Grade B (Standard)', priceMultiplier: 0.85, isRejected: false, requiresFlag: false, reason: 'Standard tolerances' };
    }
    if (metrics.moisturePct <= 22 && metrics.brokenGrainsPct <= 20 && metrics.foreignMatterPct <= 5.0) {
      return { tierId: 0, tierCode: 'C', tierName: 'Grade C (Discounted)', priceMultiplier: 0.65, isRejected: false, requiresFlag: true, reason: 'Flagged for review' };
    }
    return { tierId: 0, tierCode: 'REJ', tierName: 'Rejected', priceMultiplier: 0, isRejected: true, requiresFlag: false, reason: 'Does not meet minimums' };
  }
}
