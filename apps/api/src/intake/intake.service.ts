import { Injectable, ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { IntakeReceipt } from './entities/intake-receipt.entity';
import { Farmer } from '../farmers/entities/farmer.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { GradingService } from './grading.service';
import { PayoutService } from './payout.service';
import { CreateIntakeDto } from './dto/create-intake.dto';
import { IntakeResponseDto } from './dto/intake-response.dto';

@Injectable()
export class IntakeService {
  constructor(
    @InjectRepository(IntakeReceipt)
    private receiptRepo: Repository<IntakeReceipt>,
    @InjectRepository(Farmer)
    private farmerRepo: Repository<Farmer>,
    @InjectRepository(Warehouse)
    private warehouseRepo: Repository<Warehouse>,
    private gradingService: GradingService,
    private payoutService: PayoutService,
    private dataSource: DataSource,
    @InjectQueue('momo') private momoQueue: Queue,
    private eventEmitter: EventEmitter2,
  ) {}

  async createIntake(dto: CreateIntakeDto, agentId: string, deviceId: string): Promise<IntakeResponseDto> {
    // 1. Validate farmer
    const farmer = await this.farmerRepo.findOne({ where: { farmer_id: dto.farmer_id } });
    if (!farmer) throw new NotFoundException('Farmer not found');
    if (farmer.trust_score < 20) throw new BadRequestException('Farmer trust score too low');

    // 2. Validate warehouse capacity
    const warehouse = await this.warehouseRepo.findOne({ where: { warehouse_id: dto.warehouse_id } });
    if (!warehouse) throw new NotFoundException('Warehouse not found');

    const projectedWeight = dto.num_bags * dto.weight_per_bag_kg;
    const projectedTotal = parseFloat(warehouse.current_occupancy_kg.toString()) + projectedWeight;
    const capacityKg = parseFloat(warehouse.capacity_tons.toString()) * 1000;
    if (projectedTotal > capacityKg) {
      throw new BadRequestException(`Warehouse capacity exceeded. Available: ${capacityKg - parseFloat(warehouse.current_occupancy_kg.toString())}kg`);
    }

    // 3. Calculate grade
    const gradeResult = await this.gradingService.calculateGrade(dto.crop_type_code, dto.quality);
    if (gradeResult.isRejected) {
      throw new BadRequestException(`Produce rejected: ${gradeResult.reason}`);
    }

    // 4. Calculate payout
    const payout = this.payoutService.calculatePayout({
      numBags: dto.num_bags,
      weightPerBagKg: dto.weight_per_bag_kg,
      marketPricePerKg: dto.market_price_per_kg,
      gradeMultiplier: gradeResult.priceMultiplier,
      priorInputCosts: dto.prior_input_costs || 0,
      outstandingFees: dto.outstanding_fees || 0,
      advanceRatePct: dto.advance_rate_pct || 65,
    });

    const validation = this.payoutService.validatePayout(payout);
    if (!validation.valid) {
      throw new BadRequestException(validation.errors.join(', '));
    }

    // 5. Generate receipt number
    const receiptNumber = this.generateReceiptNumber();

    // 6. Save receipt + update warehouse occupancy in transaction
    const receipt = await this.dataSource.transaction(async manager => {
      const newReceipt = manager.create(IntakeReceipt, {
        receipt_number: receiptNumber,
        farmer_id: dto.farmer_id,
        warehouse_id: dto.warehouse_id,
        agent_id: agentId,
        crop_type_id: dto.crop_type_id,
        grade_tier_id: gradeResult.tierId,
        moisture_pct: dto.quality.moisture_pct,
        broken_grains_pct: dto.quality.broken_grains_pct,
        foreign_matter_pct: dto.quality.foreign_matter_pct,
        visible_defects: dto.visible_defects,
        num_bags: dto.num_bags,
        weight_per_bag_kg: dto.weight_per_bag_kg,
        total_weight_kg: payout.totalWeightKg,
        photo_urls: dto.photo_urls || [],
        gps_latitude: dto.gps_latitude,
        gps_longitude: dto.gps_longitude,
        geofence_verified: dto.geofence_verified || false,
        market_price_per_kg: dto.market_price_per_kg,
        grade_multiplier: gradeResult.priceMultiplier,
        gross_value: payout.grossValue,
        prior_input_costs: dto.prior_input_costs || 0,
        outstanding_fees: dto.outstanding_fees || 0,
        net_value: payout.netValue,
        advance_rate_pct: dto.advance_rate_pct || 65,
        advance_amount: payout.advanceAmount,
        balance_amount: payout.balanceAmount,
        status: 'pending_advance',
        device_id: deviceId,
        quality_metadata: dto.quality_metadata || {},
      });

      const saved = await manager.save(newReceipt);

      // Update warehouse occupancy
      await manager.update(Warehouse, dto.warehouse_id, {
        current_occupancy_kg: projectedTotal,
      });

      return saved;
    });

    // 7. Queue MoMo disbursement
    if (payout.advanceAmount > 0) {
      await this.momoQueue.add('disburse', {
        receipt_id: receipt.receipt_id,
        farmer_id: farmer.farmer_id,
        phone_number: farmer.momo_account || farmer.phone_number,
        amount: payout.advanceAmount,
        provider: farmer.momo_provider || 'orange_money',
      }, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 30000 },
      });
    }

    // 8. Emit event for WebSocket
    this.eventEmitter.emit('intake.created', {
      receipt_id: receipt.receipt_id,
      warehouse_id: receipt.warehouse_id,
      total_weight_kg: receipt.total_weight_kg,
      grade_tier: gradeResult.tierCode,
    });

    return this.mapToResponse(receipt, farmer, warehouse, gradeResult, payout);
  }

  async findAll(filters: any) {
    const query = this.receiptRepo.createQueryBuilder('receipt')
      .leftJoinAndSelect('receipt.farmer', 'farmer')
      .leftJoinAndSelect('receipt.warehouse', 'warehouse')
      .leftJoinAndSelect('receipt.gradeTier', 'gradeTier')
      .orderBy('receipt.created_at', 'DESC');

    if (filters.status) query.andWhere('receipt.status = :status', { status: filters.status });
    if (filters.crop_type) query.andWhere('receipt.crop_type_id = :cropType', { cropType: filters.crop_type });
    if (filters.grade_tier) query.andWhere('receipt.grade_tier_id = :gradeTier', { gradeTier: filters.grade_tier });
    if (filters.warehouse_id) query.andWhere('receipt.warehouse_id = :warehouseId', { warehouseId: filters.warehouse_id });
    if (filters.farmer_id) query.andWhere('receipt.farmer_id = :farmerId', { farmerId: filters.farmer_id });
    if (filters.date_from) query.andWhere('receipt.received_at >= :dateFrom', { dateFrom: filters.date_from });
    if (filters.date_to) query.andWhere('receipt.received_at <= :dateTo', { dateTo: filters.date_to });

    const page = parseInt(filters.page) || 1;
    const limit = Math.min(parseInt(filters.limit) || 20, 100);
    const skip = (page - 1) * limit;

    const [data, total] = await query.skip(skip).take(limit).getManyAndCount();

    return {
      data: data.map(r => this.mapToResponse(r, r.farmer, r.warehouse, null, null)),
      meta: { total, page, limit, total_pages: Math.ceil(total / limit) },
    };
  }

  async findOne(receiptId: string) {
    const receipt = await this.receiptRepo.findOne({
      where: { receipt_id: receiptId },
      relations: ['farmer', 'warehouse', 'gradeTier', 'cropType'],
    });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }

  private generateReceiptNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `RCPT-${timestamp}-${random}`;
  }

  private mapToResponse(receipt: IntakeReceipt, farmer: Farmer, warehouse: Warehouse, grade: any, payout: any): IntakeResponseDto {
    return {
      receipt_id: receipt.receipt_id,
      receipt_number: receipt.receipt_number,
      status: receipt.status,
      farmer: {
        farmer_id: farmer.farmer_id,
        full_name: farmer.full_name,
        phone_number: farmer.phone_number,
      },
      produce: {
        crop_type: receipt.cropType?.crop_code || 'RICE',
        total_weight_kg: receipt.total_weight_kg,
        num_bags: receipt.num_bags,
        grade_tier: grade ? {
          tier_code: grade.tierCode,
          tier_name: grade.tierName,
          price_multiplier: grade.priceMultiplier,
        } : undefined,
        quality: {
          moisture_pct: receipt.moisture_pct,
          broken_grains_pct: receipt.broken_grains_pct,
          foreign_matter_pct: receipt.foreign_matter_pct,
        },
      },
      financial: {
        market_price_per_kg: receipt.market_price_per_kg,
        gross_value: receipt.gross_value,
        prior_input_costs: receipt.prior_input_costs,
        outstanding_fees: receipt.outstanding_fees,
        net_value: receipt.net_value,
        advance_rate_pct: receipt.advance_rate_pct,
        advance_amount: receipt.advance_amount,
        balance_amount: receipt.balance_amount,
      },
      warehouse: {
        warehouse_id: warehouse.warehouse_id,
        facility_name: warehouse.facility_name,
      },
      created_at: receipt.created_at,
    };
  }
}
