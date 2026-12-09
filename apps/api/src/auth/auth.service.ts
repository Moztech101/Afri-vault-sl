import { BadRequestException, HttpException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from '../admins/entities/admin.entity';
import { ADMIN_TOKEN_HOURS, checkPassword, hashPassword, signToken, strongEnough } from '../security/security';
import { PERMISSION_KEYS } from '../security/permissions';
import { AuditService } from '../security/audit.service';

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Admin) private readonly repo: Repository<Admin>,
    private readonly audit: AuditService,
  ) {}

  private shape(a: any) {
    const owner = a.role === 'owner';
    return {
      id: a.id,
      username: a.username,
      role: a.role,
      fullName: a.full_name,
      permissions: owner ? ['*'] : Array.isArray(a.permissions) ? a.permissions : [],
    };
  }

  // Sign in. Wrong guesses are counted: 5 in a row locks the account for 15 minutes.
  async login(username: string, password: string, ip?: string) {
    const name = String(username || '').trim().toLowerCase();
    const bad = () => new UnauthorizedException('Invalid username or password');
    if (!name || !password) throw bad();

    const rows = await this.repo.query(`SELECT * FROM admins WHERE lower(username) = $1 LIMIT 1`, [name]);
    const admin = rows[0];
    if (!admin) {
      await hashPassword(String(password)); // keep the timing the same whether or not the user exists
      throw bad();
    }
    if (admin.locked_until && new Date(admin.locked_until).getTime() > Date.now()) {
      throw new HttpException('Too many wrong attempts. Try again in a few minutes.', 429);
    }
    if (admin.active === false) throw bad();

    const res = await checkPassword(String(password), admin.password);
    if (!res.ok) {
      const fails = Number(admin.failed_logins || 0) + 1;
      const lock = fails >= MAX_FAILS;
      await this.repo
        .query(`UPDATE admins SET failed_logins = $1, locked_until = $2 WHERE id = $3`, [
          lock ? 0 : fails,
          lock ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null,
          admin.id,
        ])
        .catch(() => undefined);
      this.audit.log({ actorId: admin.id, actorName: admin.username, action: lock ? 'LOGIN LOCKED' : 'LOGIN FAILED', ip });
      throw bad();
    }

    // Success: clear the counters, and quietly upgrade an old plain-text password to a hash
    const newHash = res.upgrade ? await hashPassword(String(password)) : admin.password;
    await this.repo
      .query(`UPDATE admins SET failed_logins = 0, locked_until = NULL, last_login_at = NOW(), password = $1 WHERE id = $2`, [newHash, admin.id])
      .catch(async () => {
        await this.repo.query(`UPDATE admins SET password = $1 WHERE id = $2`, [newHash, admin.id]);
      });
    this.audit.log({ actorId: admin.id, actorName: admin.username, action: 'LOGIN', ip });

    return {
      admin: this.shape(admin),
      token: signToken('admin', String(admin.id), ADMIN_TOKEN_HOURS * 60 * 60 * 1000),
      expiresInHours: ADMIN_TOKEN_HOURS,
    };
  }

  async me(adminId: string) {
    const rows = await this.repo.query(`SELECT * FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    if (!rows[0]) throw new NotFoundException('Account not found');
    return this.shape(rows[0]);
  }

  async changeOwnPassword(adminId: string, currentPassword: string, newPassword: string) {
    const rows = await this.repo.query(`SELECT * FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    const admin = rows[0];
    if (!admin) throw new NotFoundException('Account not found');
    const res = await checkPassword(String(currentPassword || ''), admin.password);
    if (!res.ok) throw new UnauthorizedException('Current password is incorrect');
    const weak = strongEnough(newPassword, admin.username);
    if (weak) throw new BadRequestException(weak);
    await this.repo.query(`UPDATE admins SET password = $1 WHERE id = $2`, [await hashPassword(newPassword), admin.id]);
    this.audit.log({ actorId: admin.id, actorName: admin.username, action: 'PASSWORD CHANGED' });
    return { success: true, message: 'Password changed successfully' };
  }

  // ---------- staff management (owner only, enforced by the guard) ----------

  async listStaff() {
    try {
      return await this.repo.query(
        `SELECT id::text AS id, username, role, full_name, permissions, active, last_login_at, created_at
         FROM admins ORDER BY (role = 'owner') DESC, created_at ASC`,
      );
    } catch {
      return this.repo.query(`SELECT id::text AS id, username, role, full_name, created_at FROM admins ORDER BY created_at ASC`);
    }
  }

  private cleanPerms(p: any): string[] {
    const list = Array.isArray(p) ? p : [];
    return Array.from(new Set(list.map((x: any) => String(x)).filter((x: string) => PERMISSION_KEYS.indexOf(x) !== -1)));
  }

  async createStaff(actor: any, dto: any) {
    const username = String(dto?.username || '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new BadRequestException('Username: 3-30 letters, numbers, dot, dash or underscore');
    const weak = strongEnough(dto?.password, username);
    if (weak) throw new BadRequestException(weak);
    const role = dto?.role === 'owner' ? 'owner' : 'staff';
    const perms = this.cleanPerms(dto?.permissions);
    if (role === 'staff' && perms.length === 0) throw new BadRequestException('Choose at least one thing this person may do');

    const exists = await this.repo.query(`SELECT 1 FROM admins WHERE lower(username) = $1`, [username]);
    if (exists[0]) throw new BadRequestException('That username is already taken');

    const rows = await this.repo.query(
      `INSERT INTO admins (username, password, role, full_name, permissions, active, created_by)
       VALUES ($1, $2, $3, $4, $5::jsonb, true, $6)
       RETURNING id::text AS id, username, role, full_name, permissions, active, created_at`,
      [username, await hashPassword(String(dto.password)), role, String(dto?.fullName || '').trim().slice(0, 100) || username, JSON.stringify(perms), actor?.username || null],
    );
    this.audit.log({ actorId: actor?.id, actorName: actor?.username, action: 'STAFF CREATED', target: username, detail: `${role}: ${perms.join(',')}` });
    return rows[0];
  }

  private async otherActiveOwners(exceptId: string): Promise<number> {
    const rows = await this.repo.query(
      `SELECT COUNT(*)::int AS n FROM admins WHERE role = 'owner' AND COALESCE(active, true) = true AND id::text <> $1`,
      [exceptId],
    );
    return rows[0]?.n || 0;
  }

  async updateStaff(actor: any, id: string, dto: any) {
    const rows = await this.repo.query(`SELECT * FROM admins WHERE id::text = $1 LIMIT 1`, [String(id)]);
    const target = rows[0];
    if (!target) throw new NotFoundException('Staff member not found');
    const self = String(actor?.id) === String(target.id);

    const role = dto?.role === undefined ? target.role : dto.role === 'owner' ? 'owner' : 'staff';
    const active = dto?.active === undefined ? target.active !== false : !!dto.active;
    const perms = dto?.permissions === undefined ? (Array.isArray(target.permissions) ? target.permissions : []) : this.cleanPerms(dto.permissions);
    const fullName = dto?.fullName === undefined ? target.full_name : String(dto.fullName || '').trim().slice(0, 100);

    if (self && (role !== target.role || active === false)) throw new BadRequestException('You cannot change your own role or switch yourself off');
    if (target.role === 'owner' && (role !== 'owner' || !active) && (await this.otherActiveOwners(String(target.id))) < 1) {
      throw new BadRequestException('There must always be at least one active owner');
    }
    if (role === 'staff' && perms.length === 0 && active) throw new BadRequestException('Choose at least one thing this person may do');

    await this.repo.query(
      `UPDATE admins SET role = $1, active = $2, permissions = $3::jsonb, full_name = $4 WHERE id = $5`,
      [role, active, JSON.stringify(perms), fullName, target.id],
    );
    this.audit.log({
      actorId: actor?.id,
      actorName: actor?.username,
      action: 'STAFF UPDATED',
      target: target.username,
      detail: `${role}, ${active ? 'active' : 'switched off'}: ${perms.join(',')}`,
    });
    return { success: true };
  }

  async resetStaffPassword(actor: any, id: string, newPassword: string) {
    const rows = await this.repo.query(`SELECT username FROM admins WHERE id::text = $1 LIMIT 1`, [String(id)]);
    if (!rows[0]) throw new NotFoundException('Staff member not found');
    const weak = strongEnough(newPassword, rows[0].username);
    if (weak) throw new BadRequestException(weak);
    await this.repo.query(`UPDATE admins SET password = $1, failed_logins = 0, locked_until = NULL WHERE id::text = $2`, [
      await hashPassword(newPassword),
      String(id),
    ]);
    this.audit.log({ actorId: actor?.id, actorName: actor?.username, action: 'PASSWORD RESET', target: rows[0].username });
    return { success: true };
  }

  async recentActivity(limit: number) {
    return this.audit.recent(limit);
  }
}
