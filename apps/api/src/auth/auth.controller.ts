import { Controller, Post, Body, UnauthorizedException } from '@nestjs/common';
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
        token: admin.id, // simple token = admin ID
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
}
