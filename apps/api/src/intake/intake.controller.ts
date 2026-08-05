import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { IntakeService } from './intake.service';
import { CreateIntakeDto } from './dto/create-intake.dto';

@ApiTags('Intake')
@Controller('intake')
export class IntakeController {
  constructor(private readonly intakeService: IntakeService) {}

  @Post()
  @ApiOperation({ summary: 'Create new intake receipt' })
  @ApiResponse({ status: 201, description: 'Receipt created' })
  create(@Body() createIntakeDto: CreateIntakeDto) {
    return this.intakeService.create(createIntakeDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all intake receipts' })
  @ApiResponse({ status: 200, description: 'List of receipts' })
  findAll() {
    return this.intakeService.findAll();
  }

  @Get(':receipt_number')
  @ApiOperation({ summary: 'Get receipt by number' })
  @ApiResponse({ status: 200, description: 'Receipt found' })
  findOne(@Param('receipt_number') receipt_number: string) {
    return this.intakeService.findOne(receipt_number);
  }
}
