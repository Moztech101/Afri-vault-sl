import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

const STATUSES = ['new', 'contacted', 'negotiating', 'won', 'lost'];

@Injectable()
export class LeadsService {
  constructor(private readonly ds: DataSource) {}

  // phone (last 8 digits) -> times of recent requests, to stop spam on the public form
  private recent = new Map<string, number[]>();

  private async requireAdmin(adminId?: string) {
    if (!adminId) throw new ForbiddenException('Admin sign-in required');
    const rows = await this.ds.query(`SELECT id FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    if (!rows.length) throw new ForbiddenException('Admin sign-in required');
  }

  // Public: someone fills in the "Request produce" form
  async create(body: any) {
    // A hidden field real people never fill in. Bots do. Pretend it worked and drop it.
    if (body?.website) return { success: true };

    const clean = (v: any, max: number) => {
      const s = String(v ?? '').trim().slice(0, max);
      return s || null;
    };

    const name = clean(body?.name, 120);
    const phone = clean(body?.phone, 40);
    const digits = String(phone || '').replace(/\D/g, '');
    if (!name) throw new BadRequestException('Please enter your name');
    if (digits.length < 8) throw new BadRequestException('Please enter a valid phone number');

    // At most 3 requests per phone number per hour
    const key = digits.slice(-8);
    const now = Date.now();
    const hits = (this.recent.get(key) || []).filter((t) => now - t < 60 * 60 * 1000);
    if (hits.length >= 3) {
      throw new BadRequestException('We already received your requests. We will contact you soon.');
    }
    hits.push(now);
    this.recent.set(key, hits);

    const qty = Number(body?.quantityKg);

    await this.ds.query(
      `INSERT INTO buyer_leads (name, company, phone, email, crop_type, quantity_kg, location, message, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'website')`,
      [
        name,
        clean(body?.company, 160),
        phone,
        clean(body?.email, 160),
        clean(body?.cropType, 80),
        Number.isFinite(qty) && qty > 0 ? qty : null,
        clean(body?.location, 160),
        clean(body?.message, 1000),
      ],
    );
    return { success: true };
  }

  // Admin: list everything
  async list(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(
      `SELECT id, name, company, phone, email, crop_type, quantity_kg, location, message, status, notes, source, created_at
       FROM buyer_leads
       ORDER BY created_at DESC
       LIMIT 1000`,
    );
  }

  // Admin: change status and/or notes
  async update(adminId: string | undefined, id: string, body: any) {
    await this.requireAdmin(adminId);

    let status: string | null = null;
    if (body?.status !== undefined) {
      status = String(body.status).toLowerCase();
      if (!STATUSES.includes(status)) throw new BadRequestException('Unknown status');
    }
    const notes = body?.notes === undefined ? null : String(body.notes).slice(0, 2000);

    const rows = await this.ds.query(
      `UPDATE buyer_leads
       SET status = COALESCE($1, status), notes = COALESCE($2, notes), updated_at = NOW()
       WHERE id::text = $3
       RETURNING id, status, notes`,
      [status, notes, String(id)],
    );
    if (!rows.length) throw new NotFoundException('Lead not found');
    return rows[0];
  }
}
