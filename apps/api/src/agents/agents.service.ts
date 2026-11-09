import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'crypto';

@Injectable()
export class AgentsService {
  constructor(private readonly db: DataSource) {}

  // ---- PIN hashing (built-in crypto, no extra packages) ----
  private hashPin(pin: string): string {
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(pin, salt, 32).toString('hex');
    return `${salt}:${hash}`;
  }

  private verifyPin(pin: string, stored: string): boolean {
    const [salt, hash] = (stored || '').split(':');
    if (!salt || !hash) return false;
    const test = scryptSync(pin, salt, 32);
    const real = Buffer.from(hash, 'hex');
    return test.length === real.length && timingSafeEqual(test, real);
  }

  private normalizePhone(phone: any): string | null {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    if (digits.length < 8) return null;
    if (digits.startsWith('232')) return digits;
    if (digits.startsWith('0')) return '232' + digits.slice(1);
    return '232' + digits;
  }

  // ---- Only the owner may manage agents ----
  async requireOwner(adminId?: string) {
    if (!adminId) throw new ForbiddenException('Owner access only');
    let rows: any[] = [];
    try {
      rows = await this.db.query(`SELECT role FROM admins WHERE id::text = $1 LIMIT 1`, [adminId]);
    } catch {
      rows = [];
    }
    if (!rows[0] || rows[0].role !== 'owner') throw new ForbiddenException('Owner access only');
  }

  async list() {
    return this.db.query(
      `SELECT a.id, a.full_name, a.phone, a.email, a.district, a.status, a.show_public, a.created_at,
              (SELECT COUNT(*) FROM farmers f WHERE f.registered_by = a.id::text) AS farmers_registered
       FROM agents a ORDER BY a.created_at DESC`,
    );
  }

  async create(dto: any) {
    const fullName = String(dto.fullName || '').trim();
    const phone = this.normalizePhone(dto.phone);
    if (!fullName) throw new BadRequestException('Agent name is required');
    if (!phone) throw new BadRequestException('A valid phone number is required');

    const dup = await this.db.query(
      `SELECT id FROM agents WHERE right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = $1 LIMIT 1`,
      [phone.slice(-8)],
    );
    if (dup.length) throw new BadRequestException('An agent with this phone number already exists');

    const pin = String(randomInt(100000, 1000000)); // 6 digits
    const rows = await this.db.query(
      `INSERT INTO agents (full_name, phone, email, district, pin, status, show_public)
       VALUES ($1, $2, $3, $4, $5, 'active', $6)
       RETURNING id, full_name, phone, email, district, status, show_public, created_at`,
      [fullName, phone, dto.email || null, dto.district || null, this.hashPin(pin), dto.showPublic !== false],
    );
    return { ...rows[0], pin }; // PIN is shown once
  }

  async resetPin(id: string) {
    const pin = String(randomInt(100000, 1000000));
    const rows = await this.db.query(
      `UPDATE agents SET pin = $1, failed_attempts = 0, locked_until = NULL
       WHERE id::text = $2 RETURNING id, full_name, phone`,
      [this.hashPin(pin), id],
    );
    if (!rows[0]) throw new BadRequestException('Agent not found');
    return { ...rows[0], pin };
  }

  async setStatus(id: string, status: string) {
    if (!['active', 'inactive'].includes(status)) throw new BadRequestException('Invalid status');
    await this.db.query(`UPDATE agents SET status = $1 WHERE id::text = $2`, [status, id]);
    return { success: true, status };
  }

  // Public list for "find your nearest agent": no PINs, only opted-in agents
  async publicList() {
    return this.db.query(
      `SELECT full_name, phone, district FROM agents
       WHERE status = 'active' AND show_public = true ORDER BY district, full_name`,
    );
  }

  async login(phone: string, pin: string) {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    const generic = { success: false, message: 'Invalid phone or PIN' };
    if (digits.length < 8 || !pin) return generic;

    const rows = await this.db.query(
      `SELECT * FROM agents WHERE right(regexp_replace(phone, '[^0-9]', '', 'g'), 8) = $1 LIMIT 1`,
      [digits.slice(-8)],
    );
    const agent = rows[0];
    if (!agent) return generic;

    if (agent.status !== 'active') {
      return { success: false, message: 'This account is inactive. Contact the owner.' };
    }
    if (agent.locked_until && new Date(agent.locked_until).getTime() > Date.now()) {
      return { success: false, message: 'Too many wrong attempts. Try again in 15 minutes.' };
    }

    if (!this.verifyPin(String(pin).trim(), agent.pin)) {
      const attempts = Number(agent.failed_attempts || 0) + 1;
      if (attempts >= 5) {
        await this.db.query(
          `UPDATE agents SET failed_attempts = 0, locked_until = NOW() + INTERVAL '15 minutes' WHERE id = $1`,
          [agent.id],
        );
      } else {
        await this.db.query(`UPDATE agents SET failed_attempts = $1 WHERE id = $2`, [attempts, agent.id]);
      }
      return generic;
    }

    await this.db.query(`UPDATE agents SET failed_attempts = 0, locked_until = NULL WHERE id = $1`, [agent.id]);
    return {
      success: true,
      agent: { id: agent.id, fullName: agent.full_name, phone: agent.phone, district: agent.district },
    };
  }
}
