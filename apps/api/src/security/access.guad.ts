import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { readToken } from './security';
import { AuditService } from './audit.service';

// What a route needs:
//   'public'  anyone (the route checks its own token if it needs one)
//   'admin'   any signed-in staff member
//   'owner'   the owner only
//   [perms]   staff holding at least ONE of these permissions (the owner always passes)
//   { agent: [perms] }  same, or a field agent who is signed in
type Access = 'public' | 'admin' | 'owner' | string[] | { agent: string[] };
type Rule = [string, RegExp, Access];

const ALL = '*';

// First match wins. ANYTHING NOT LISTED HERE IS OWNER-ONLY, so a new route is locked until you decide who may use it.
const RULES: Rule[] = [
  // ----- open to the world (public pages and sign-in) -----
  ['GET', /^\/$/, 'public'],
  ['GET', /^\/(health|dashboard\/health)$/, 'public'],
  ['GET', /^\/public\/stats$/, 'public'],
  ['POST', /^\/auth\/(login|verify)$/, 'public'],
  ['GET', /^\/fx\//, 'public'],
  ['GET', /^\/price-history\//, 'public'], // the service hides farmgate from non-admins
  ['GET', /^\/marketplace\/(listings|config|photo|my-orders|my-receipts|receipt)(\/|$)/, 'public'],
  ['POST', /^\/marketplace\/(guest-orders|orders|orders\/reference)$/, 'public'],
  [ALL, /^\/review\/(public|farmer|buyer|agent)(\/|$)/, 'public'], // each checks its own signed session
  ['POST', /^\/buyer-accounts\/(register|login)$/, 'public'],
  ['POST', /^\/farmers\/login$/, 'public'],
  ['GET', /^\/agents\/public$/, 'public'],
  ['POST', /^\/agents\/login$/, 'public'],
  ['GET', /^\/intake-receipts\/verify\//, 'public'],
  ['POST', /^\/leads$/, 'public'],
  ['GET', /^\/warehouses\/seed$/, ['warehouses']],
  ['GET', /^\/warehouses(\/[^/]+)?$/, 'public'],

  // ----- TEMPORARY: farmer / buyer portals still read their own data by id (phase 2 gives them signed sessions) -----
  ['GET', /^\/(intake-receipts|payments|storage-fees)\/farmer\//, 'public'],
  ['GET', /^\/buyer-purchases\/buyer\//, 'public'],

  // ----- field agents (or staff) -----
  // The farmer list is also read by several staff pages as a name lookup, so those permissions may read it
  ['GET', /^\/farmers$/, { agent: ['farmers', 'receipts', 'payments', 'storage_fees', 'financing', 'reports', 'sms', 'leads', 'trading', 'dashboard'] }],
  ['POST', /^\/farmers$/, { agent: ['farmers'] }],
  ['POST', /^\/intake-receipts$/, { agent: ['receipts'] }],

  // ----- staff areas -----
  ['GET', /^\/(dashboard\/stats|admin\/dashboard)$/, ['dashboard', 'revenue']],
  ['POST', /^\/admin\/warehouses$/, ['warehouses']],
  ['*', /^\/admin\/receipts/, ['receipts']],
  ['POST', /^\/warehouses$/, ['warehouses']],
  ['GET', /^\/buyer-purchases\/stats$/, ['buyers', 'revenue', 'dashboard']],
  ['GET', /^\/buyers\/active$/, ['buyers', 'trading', 'marketplace']],
  ['GET', /^\/review\/receipts/, ['receipts', 'payments', 'storage_fees', 'warehouses', 'trading']],
  ['GET', /^\/review\/buyer-accounts/, ['buyers', 'leads']],
  ['*', /^\/farmers(\/|$)/, ['farmers', 'receipts']],
  ['*', /^\/intake-receipts\/unstocked$/, ['trading', 'receipts']],
  ['GET', /^\/intake-receipts(\/|$)/, ['receipts', 'trading', 'payments', 'storage_fees', 'farmers', 'dashboard', 'reports', 'warehouses']],
  ['*', /^\/intake(\/|$)/, ['receipts']],
  ['GET', /^\/(payments|storage-fees)(\/|$)/, ['payments', 'storage_fees', 'dashboard', 'reports']],
  ['*', /^\/payments(\/|$)/, ['payments', 'dashboard']],
  ['*', /^\/storage-fees(\/|$)/, ['storage_fees', 'payments']],
  ['*', /^\/input-financing(\/|$)/, ['financing']],
  ['*', /^\/company-stock(\/|$)/, ['trading', 'dashboard']],
  ['*', /^\/(buyers|buyer-accounts|buyer-purchases)(\/|$)/, ['buyers']],
  ['*', /^\/review\/farmers/, ['farmers']],
  ['*', /^\/review\/receipts/, ['receipts']],
  ['*', /^\/review\/buyer-accounts/, ['buyers']],
  ['*', /^\/marketplace\/admin\//, ['marketplace']],
  ['*', /^\/leads(\/|$)/, ['leads']],
  ['*', /^\/market-prices(\/|$)/, ['prices', 'analytics']],
  ['*', /^\/prices(\/|$)/, ['prices']],
  ['*', /^\/sms(\/|$)/, ['sms']],
  ['*', /^\/agents(\/|$)/, ['agents']],
  ['*', /^\/momo\/status$/, ['payments']],
  ['*', /^\/momo\//, 'owner'],
  ['*', /^\/dashboard\//, ['dashboard']],

  // ----- own account and staff management -----
  ['GET', /^\/auth\/me$/, 'admin'],
  ['POST', /^\/auth\/change-password$/, 'admin'],
  ['*', /^\/auth\//, 'owner'],
];

function cleanPath(req: any): string {
  let p = String(req.path || req.url || '/').split('?')[0];
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  return p;
}

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly ds: DataSource, private readonly audit: AuditService) {}

  // Small short-lived memory so we do not ask the database on every single click
  private cache = new Map<string, { at: number; row: any }>();

  private async lookup(table: 'admins' | 'agents', id: string): Promise<any | null> {
    const key = `${table}:${id}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < 15000) return hit.row;
    let row: any = null;
    try {
      const rows =
        table === 'admins'
          ? await this.ds.query(
              `SELECT id::text AS id, username, role, full_name, permissions, active FROM admins WHERE id::text = $1 LIMIT 1`,
              [id],
            )
          : await this.ds.query(`SELECT id::text AS id, status FROM agents WHERE id::text = $1 LIMIT 1`, [id]);
      row = rows[0] || null;
    } catch {
      // The new columns are not there yet (SQL not run): fall back to the old shape so nobody is locked out
      if (table === 'admins') {
        const rows = await this.ds.query(`SELECT id::text AS id, username, role, full_name FROM admins WHERE id::text = $1 LIMIT 1`, [id]);
        row = rows[0] ? { ...rows[0], permissions: [], active: true } : null;
      }
    }
    this.cache.set(key, { at: Date.now(), row });
    if (this.cache.size > 500) this.cache.clear();
    return row;
  }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const method = String(req.method || 'GET').toUpperCase();
    if (method === 'OPTIONS') return true;
    const path = cleanPath(req);

    // 1. Who is this? Only a properly signed admin token counts. A bare id in the header is thrown away,
    //    and a valid token is swapped for the real admin id so the older code keeps working.
    let admin: any = null;
    const fromHeader = readToken('admin', req.headers['x-admin-id']);
    const fromBearer = readToken('admin', req.headers['authorization']);
    const adminId = fromHeader || fromBearer;
    delete req.headers['x-admin-id'];
    if (adminId) {
      const row = await this.lookup('admins', adminId);
      if (row && row.active !== false) {
        admin = row;
        req.headers['x-admin-id'] = row.id;
        req.admin = row;
      }
    }

    // 2. What does this route need?
    let access: Access = 'owner';
    for (const [m, re, a] of RULES) {
      if ((m === ALL || m === method) && re.test(path)) {
        access = a;
        break;
      }
    }
    if (access === 'public') return true;

    const isOwner = !!admin && admin.role === 'owner';
    const perms: string[] = admin && Array.isArray(admin.permissions) ? admin.permissions : [];
    const need = (list: string[]) => isOwner || list.some((p) => perms.indexOf(p) !== -1);

    let allowed = false;
    if (access === 'owner') allowed = isOwner;
    else if (access === 'admin') allowed = !!admin;
    else if (Array.isArray(access)) allowed = !!admin && need(access);
    else if (access && typeof access === 'object') {
      if (admin && need(access.agent)) allowed = true;
      else {
        const agentId = String(req.headers['x-agent-id'] || '').trim();
        if (agentId) {
          const a = await this.lookup('agents', agentId);
          if (a && a.status === 'active') allowed = true;
        }
      }
    }

    if (!allowed) {
      if (!admin) throw new UnauthorizedException('Please sign in again');
      throw new ForbiddenException('Your account is not allowed to do this. Ask the owner to give you access.');
    }

    // 3. Keep a record of every change a staff member makes (never the request body: it may hold passwords)
    if (admin && method !== 'GET') {
      this.audit.log({ actorId: admin.id, actorName: admin.full_name || admin.username, action: `${method} ${path}`, ip: req.ip });
    }
    return true;
  }
}
