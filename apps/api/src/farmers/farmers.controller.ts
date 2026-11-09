import { Controller, Get, Post, Body, Param, Headers, UnauthorizedException } from '@nestjs/common';
import { FarmersService } from './farmers.service';

@Controller('farmers')
export class FarmersController {
  constructor(private readonly farmersService: FarmersService) {}

  @Post()
  create(@Body() createFarmerDto: any) {
    return this.farmersService.create(createFarmerDto);
  }

  @Get()
  findAll() {
    return this.farmersService.findAll();
  }

  @Post('login')
  async login(@Body() body: { phone: string; pin: string }) {
    const farmer = await this.farmersService.findByPhone(body.phone);
    if (!farmer) {
      return { success: false, message: 'Farmer not found' };
    }
    if (!farmer.pin || String(farmer.pin) !== String(body.pin ?? '').trim()) {
      return { success: false, message: 'Invalid PIN' };
    }
    return {
      success: true,
      farmer: {
        id: farmer.id,
        fullName: farmer.full_name,
        phone: farmer.phone,
        location: farmer.location,
        farmSize: farmer.farm_size,
      },
    };
  }

  // Admin only: farmer photo and ID card photo
  @Get(':id/photos')
  async photos(@Param('id') id: string, @Headers('x-admin-id') adminId?: string) {
    if (!(await this.farmersService.isAdmin(adminId))) {
      throw new UnauthorizedException('Admin only');
    }
    return this.farmersService.getPhotos(id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.farmersService.findOne(id);
  }
}
