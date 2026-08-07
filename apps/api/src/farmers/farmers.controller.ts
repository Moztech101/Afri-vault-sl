import { RegisterFarmerDto } from './dto/register-farmer.dto';
import { FarmerLoginDto } from './dto/farmer-login.dto';
import { UnauthorizedException } from '@nestjs/common';
import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { FarmersService } from './farmers.service';
import { CreateFarmerDto } from './dto/create-farmer.dto';

@ApiTags('Farmers')
@Controller('farmers')
export class FarmersController {
  constructor(private readonly farmersService: FarmersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all farmers' })
  @ApiResponse({ status: 200, description: 'List of all farmers' })
  findAll() {
    return this.farmersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get farmer by ID' })
  @ApiResponse({ status: 200, description: 'Farmer found' })
  @ApiResponse({ status: 404, description: 'Farmer not found' })
  findOne(@Param('id') id: string) {
    return this.farmersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create new farmer' })
  @ApiResponse({ status: 201, description: 'Farmer created' })
  create(@Body() createFarmerDto: CreateFarmerDto) {
    return this.farmersService.create(createFarmerDto);
  }
  @Post('register')
  async register(@Body() dto: RegisterFarmerDto) {
    return this.farmersService.register(dto);
  }

  @Post('login')
  async login(@Body() dto: FarmerLoginDto) {
    return this.farmersService.login(dto);
  }

  @Get('me')
  async getMe(@Headers('authorization') auth: string) {
    const token = auth?.replace('Bearer ', '');
    if (!token) throw new UnauthorizedException();
    return this.farmersService.getMe(token);
  }

  @Get('me/receipts')
  async getMyReceipts(@Headers('authorization') auth: string) {
    const token = auth?.replace('Bearer ', '');
    if (!token) throw new UnauthorizedException();
    return this.farmersService.getMyReceipts(token);
  }

  @Get('me/balance')
  async getMyBalance(@Headers('authorization') auth: string) {
    const token = auth?.replace('Bearer ', '');
    if (!token) throw new UnauthorizedException();
    return this.farmersService.getMyBalance(token);
  }
}
