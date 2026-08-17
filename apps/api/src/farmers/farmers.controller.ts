import { Controller, Get, Post, Body, Param } from '@nestjs/common';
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

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.farmersService.findOne(id);
  }

  @Post('login')
  async login(@Body() body: { phone: string; pin: string }) {
    const farmer = await this.farmersService.findByPhone(body.phone);
    if (!farmer) {
      return { success: false, message: 'Farmer not found' };
    }
    if (farmer.pin && farmer.pin !== body.pin) {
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
}
