import { Body, Controller, Get, Param, Post, Query, Req, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PERMISSIONS, PRESETS } from '../security/permissions';
import { readToken } from '../security/security';

// Which routes need which permission is decided in one place: security/access.guard.ts
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() dto: { username: string; password: string }, @Req() req: any) {
    const r = await this.authService.login(dto?.username, dto?.password, req.ip);
    return { success: true, admin: r.admin, token: r.token, expiresInHours: r.expiresInHours };
  }

  // The portal asks this to check a saved session is still good (and to refresh the permission list)
  @Post('verify')
  async verify(@Body() dto: { token: string }) {
    const id = readToken('admin', dto?.token);
    if (!id) throw new UnauthorizedException('Invalid token');
    return this.authService.me(id);
  }

  @Get('me')
  me(@Req() req: any) {
    return this.authService.me(req.admin.id);
  }

  @Post('change-password')
  changePassword(@Body() dto: { currentPassword: string; newPassword: string }, @Req() req: any) {
    return this.authService.changeOwnPassword(req.admin.id, dto?.currentPassword, dto?.newPassword);
  }

  // ----- owner only -----
  @Get('permissions')
  permissions() {
    return { permissions: PERMISSIONS, presets: PRESETS };
  }

  @Get('staff')
  staff() {
    return this.authService.listStaff();
  }

  @Post('staff')
  createStaff(@Body() dto: any, @Req() req: any) {
    return this.authService.createStaff(req.admin, dto);
  }

  @Post('staff/:id')
  updateStaff(@Param('id') id: string, @Body() dto: any, @Req() req: any) {
    return this.authService.updateStaff(req.admin, id, dto);
  }

  @Post('staff/:id/password')
  resetPassword(@Param('id') id: string, @Body() dto: { newPassword: string }, @Req() req: any) {
    return this.authService.resetStaffPassword(req.admin, id, dto?.newPassword);
  }

  @Get('audit')
  audit(@Query('limit') limit?: string) {
    return this.authService.recentActivity(Number(limit) || 100);
  }
}
