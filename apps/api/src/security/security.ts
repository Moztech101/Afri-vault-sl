import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'crypto';

// ------------------------------------------------------------------
// Signed session tokens: "<kind>:<id>.<expiry>.<signature>"
// Same scheme the farmer and buyer sessions already use, so one secret covers all.
// Set AUTH_SECRET in Render (a long random string) so the secret is yours alone.
// ------------------------------------------------------------------
function secret() {
  const base = process.env.AUTH_SECRET || process.env.JWT_SECRET || process.env.DATABASE_URL || 'agrivault-sl';
  return createHash('sha256').update(String(base)).digest('hex');
}

export const ADMIN_TOKEN_HOURS = 12;

export function signToken(kind: string, id: string, ttlMs: number): string {
  const exp = Date.now() + ttlMs;
  const payload = `${kind}:${id}.${exp}`;
  const sig = createHmac('sha256', secret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

// Returns the id inside a valid, unexpired token of this kind, otherwise null
export function readToken(kind: string, raw?: string): string | null {
  const token = String(raw || '').replace(/^Bearer\s+/i, '').trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [who, exp, sig] = parts;
  const expected = createHmac('sha256', secret()).update(`${who}.${exp}`).digest('hex');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (!(Number(exp) > Date.now())) return null;
  const idx = who.indexOf(':');
  if (idx < 1) return null;
  if (who.slice(0, idx) !== kind) return null;
  const id = who.slice(idx + 1);
  return id || null;
}

// ------------------------------------------------------------------
// Password hashing: scrypt with a random salt. Stored as
// "scrypt$N$r$p$salt$hash" so the settings can be raised later without breaking old hashes.
// ------------------------------------------------------------------
const N = 16384;
const R = 8;
const P = 1;

function derive(password: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key as Buffer)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return `scrypt$${N}$${R}$${P}$${salt.toString('hex')}$${key.toString('hex')}`;
}

// ok = password matches. upgrade = it matched but was stored in the old plain way (or old settings), so re-hash it now.
export async function checkPassword(password: string, stored: string): Promise<{ ok: boolean; upgrade: boolean }> {
  const s = String(stored || '');
  if (!s) return { ok: false, upgrade: false };
  if (s.startsWith('scrypt$')) {
    const [, n, r, p, saltHex, hashHex] = s.split('$');
    try {
      const real = Buffer.from(hashHex, 'hex');
      const test = await derive(password, Buffer.from(saltHex, 'hex'), Number(n), Number(r), Number(p));
      const ok = test.length === real.length && timingSafeEqual(test, real);
      return { ok, upgrade: ok && (Number(n) !== N || Number(r) !== R || Number(p) !== P) };
    } catch {
      return { ok: false, upgrade: false };
    }
  }
  // Old accounts: plain text. Compare in constant time, then ask for an upgrade.
  const a = createHash('sha256').update(password).digest();
  const b = createHash('sha256').update(s).digest();
  const ok = timingSafeEqual(a, b);
  return { ok, upgrade: ok };
}

export function strongEnough(password: string, username?: string): string | null {
  const pw = String(password || '');
  if (pw.length < 8) return 'Use at least 8 characters';
  if (pw.length > 100) return 'Password is too long';
  if (username && pw.toLowerCase() === String(username).toLowerCase()) return 'Password cannot be the same as the username';
  if (/^(12345678|password|agrivault|11111111|00000000)/i.test(pw)) return 'That password is too easy to guess';
  if (!/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return 'Use letters and numbers together';
  return null;
}
