import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Agent } from './entities/agent.entity';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Agent)
    private agentRepo: Repository<Agent>,
    private jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const agent = await this.agentRepo.findOne({
      where: { phone_number: dto.phone_number, is_active: true },
    });

    if (!agent) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(dto.pin, agent.pin_hash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: agent.agent_id,
      agent_code: agent.agent_code,
      role: agent.role,
      device_id: dto.device_id,
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: 28800,
      agent: {
        agent_id: agent.agent_id,
        agent_code: agent.agent_code,
        full_name: agent.full_name,
        phone_number: agent.phone_number,
        role: agent.role,
        assigned_districts: agent.assigned_districts,
      },
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      const newAccessToken = this.jwtService.sign({
        sub: payload.sub,
        agent_code: payload.agent_code,
        role: payload.role,
      });
      return { access_token: newAccessToken, expires_in: 28800 };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
