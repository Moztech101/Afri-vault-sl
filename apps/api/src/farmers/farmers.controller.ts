import { Controller, Get, Post, Patch, Delete, Body, Param, Headers, UnauthorizedException } from '@nestjs/common';
import { FarmersService } from './farmers.service';
import { CreateFarmerDto } from './dto/create-farmer.dto';
import { UpdateFarmerDto } from './dto/update-farmer.dto';
import { RegisterFarmerDto } from './dto/register-farmer.dto';
import { FarmerLoginDto } from './dto/farmer-login.dto';

@Controller('farmers')
export class FarmersController {
  constructor(private readonly farmersService: FarmersService) {}

  // STATIC ROUTES FIRST (before :id)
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

  @Post('register')
  async register(@Body() dto: RegisterFarmerDto) {
    return this.farmersService.register(dto);
  }

  @Post('login')
  async login(@Body() dto: FarmerLoginDto) {
    return this.farmersService.login(dto);
  }

  // DYNAMIC ROUTES LAST
  @Get()
  findAll() {
    return this.farmersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.farmersService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateFarmerDto) {
    return this.farmersService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateFarmerDto) {
    return this.farmersService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.farmersService.remove(id);
  }
}
