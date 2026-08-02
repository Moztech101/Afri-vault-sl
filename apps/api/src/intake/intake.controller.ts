import { Controller, Get, Post, Body, Param, Query, Headers, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { IntakeService } from './intake.service';
import { GradingService } from './grading.service';
import { PayoutService } from './payout.service';
import { CreateIntakeDto } from './dto/create-intake.dto';
import { CalculateGradeDto } from './dto/calculate-grade.dto';
import { PayoutPreviewDto } from './dto/payout-preview.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor';
import { UseInterceptors } from '@nestjs/common';

@ApiTags('Intake')
@Controller('intake')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class IntakeController {
  constructor(
    private intakeService: IntakeService,
    private gradingService: GradingService,
    private payoutService: PayoutService,
  ) {}

  @Post()
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: 'Create warehouse intake receipt' })
  @ApiResponse({ status: 201, description: 'Receipt created successfully' })
  @ApiResponse({ status: 409, description: 'Duplicate idempotency key' })
  async create(
    @Body() dto: CreateIntakeDto,
    @CurrentUser() agent: any,
    @Headers('x-device-id') deviceId: string,
  ) {
    return this.intakeService.createIntake(dto, agent.agent_id, deviceId);
  }

  @Get()
  @ApiOperation({ summary: 'List intake receipts' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'crop_type', required: false })
  @ApiQuery({ name: 'grade_tier', required: false })
  @ApiQuery({ name: 'warehouse_id', required: false })
  @ApiQuery({ name: 'farmer_id', required: false })
  @ApiQuery({ name: 'date_from', required: false })
  @ApiQuery({ name: 'date_to', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async findAll(@Query() filters: any) {
    return this.intakeService.findAll(filters);
  }

  @Get(':receipt_id')
  @ApiOperation({ summary: 'Get receipt details' })
  async findOne(@Param('receipt_id') receiptId: string) {
    return this.intakeService.findOne(receiptId);
  }

  @Post('grading/calculate')
  @ApiOperation({ summary: 'Calculate grade without creating receipt' })
  async calculateGrade(@Body() dto: CalculateGradeDto) {
    return this.gradingService.calculateGrade(dto.crop_type_code, dto.quality);
  }

  @Post('payout/preview')
  @ApiOperation({ summary: 'Preview payout calculation' })
  async payoutPreview(@Body() dto: PayoutPreviewDto) {
    const grade = await this.gradingService.calculateGrade(dto.crop_type_code, dto.quality);
    const payout = this.payoutService.calculatePayout({
      numBags: dto.num_bags,
      weightPerBagKg: dto.weight_per_bag_kg,
      marketPricePerKg: dto.market_price_per_kg,
      gradeMultiplier: grade.priceMultiplier,
      priorInputCosts: dto.prior_input_costs || 0,
      outstandingFees: dto.outstanding_fees || 0,
      advanceRatePct: dto.advance_rate_pct || 65,
    });
    return { grade, payout };
  }
}
