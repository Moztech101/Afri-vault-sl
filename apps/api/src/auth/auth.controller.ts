import { Controller, Post, Body, Get, Param, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() dto: { username: string; password: string }) {
    try {
      const admin = await this.authService.validateAdmin(dto.username, dto.password);
      return {
        success: true,
        admin: {
          id: admin.id,
          username: admin.username,
          role: admin.role,
          fullName: admin.fullName,
        },
        token: admin.id,
      };
    } catch (e) {
      throw new UnauthorizedException('Invalid username or password');
    }
  }

  @Post('verify')
  async verify(@Body() dto: { token: string }) {
    const admin = await this.authService.findById(dto.token);
    if (!admin) throw new UnauthorizedException('Invalid token');
    return {
      id: admin.id,
      username: admin.username,
      role: admin.role,
      fullName: admin.full_name,
    };
  }

  @Get('admins')
  async getAllAdmins() {
    return this.authService.findAll();
  }

  @Post('change-password')
  async changePassword(@Body() dto: { adminId: string; currentPassword: string; newPassword: string }) {
    return this.authService.changePassword(dto.adminId, dto.currentPassword, dto.newPassword);
  }

  @Post('create-admin')
  async createAdmin(@Body() dto: { username: string; password: string; role: string; fullName: string }) {
    return this.authService.createAdmin(dto);
  }

  @Post('deactivate/:id')
  async deactivateAdmin(@Param('id') id: string) {
    return this.authService.deactivateAdmin(id);
  }
}
