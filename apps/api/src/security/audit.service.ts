import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class AuditService {
  constructor(private readonly ds: DataSource) {}

  // Fire and forget: a logging problem must never stop real work
  log(e: { actorId?: string; actorName?: string; action: string; target?: string; detail?: string; ip?: string }) {
    this.ds
      .query(`INSERT INTO audit_log (actor_id, actor_name, action, target, detail, ip) VALUES ($1, $2, $3, $4, $5, $6)`, [
        e.actorId || null,
        e.actorName || null,
        String(e.action).slice(0, 200),
        e.target ? String(e.target).slice(0, 200) : null,
        e.detail ? String(e.detail).slice(0, 500) : null,
        e.ip ? String(e.ip).slice(0, 60) : null,
      ])
      .catch(() => undefined);
  }

  async recent(limit = 100) {
    const n = Math.min(Math.max(Number(limit) || 100, 1), 500);
    return this.ds.query(
      `SELECT id::text AS id, at, actor_name, action, target, detail, ip FROM audit_log ORDER BY at DESC LIMIT ${n}`,
    );
  }
}
