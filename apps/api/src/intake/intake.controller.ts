import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { IntakeService } from './intake.service';
import { CalculateGradeDto } from './dto/calculate-grade.dto';

@Controller('intake')
export class IntakeController {
  constructor(private readonly intakeService: IntakeService) {}

  @Get()
  findAll() {
    return this.intakeService.findAll();
  }

  @Get(':receipt_number')
  findOne(@Param('receipt_number') receipt_number: string) {
    return this.intakeService.findOne(receipt_number);
  }

  @Post()
  create(@Body() data: any) {
    return this.intakeService.create(data);
  }

  @Post('grade')
  calculateGrade(@Body() dto: CalculateGradeDto) {
    return this.intakeService.calculateGrade(dto);
  }
}
