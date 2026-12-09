import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';

// Free daily rates, no key needed. The second address is the backup copy of the same data.
const SOURCES = [
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
  'https://latest.currency-api.pages.dev/v1/currencies/usd.json',
];
const TTL_MS = 6 * 60 * 60 * 1000; // look for new rates every 6 hours

export const CURRENCIES = [
  { code: 'SLE', name: 'New Leone', country: 'Sierra Leone' },
  { code: 'USD', name: 'US Dollar', country: 'United States' },
  { code: 'NGN', name: 'Naira', country: 'Nigeria' },
  { code: 'GHS', name: 'Cedi', country: 'Ghana' },
  { code: 'XOF', name: 'CFA Franc', country: 'Senegal, Ivory Coast, Mali and more' },
  { code: 'GMD', name: 'Dalasi', country: 'Gambia' },
  { code: 'LRD', name: 'Liberian Dollar', country: 'Liberia' },
  { code: 'GNF', name: 'Guinean Franc', country: 'Guinea' },
  { code: 'EUR', name: 'Euro', country: 'Europe' },
  { code: 'GBP', name: 'Pound', country: 'United Kingdom' },
];

@Injectable()
export class FxService {
  private cache: any = null;

  constructor(private readonly ds: DataSource) {}

  private async getJson(url: string): Promise<any> {
    const f: any = (globalThis as any).fetch;
    if (!f) return null;
    const ctrl: any = new (globalThis as any).AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await f(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private async fetchFresh(): Promise<any> {
    for (const url of SOURCES) {
      const json = await this.getJson(url);
      const usd = json && json.usd;
      if (!usd || typeof usd !== 'object') continue;

      const rates: any = { USD: 1 };
      for (const c of CURRENCIES) {
        const v = Number(usd[c.code.toLowerCase()]);
        if (isFinite(v) && v > 0) rates[c.code] = v;
      }
      // Some feeds still list the old leone (1,000 old = 1 new)
      if (!rates.SLE) {
        const old = Number(usd.sll);
        if (isFinite(old) && old > 0) rates.SLE = old / 1000;
      }
      // You can pin the leone to the Bank of Sierra Leone rate: set SLE_PER_USD in Render
      const pinned = Number(process.env.SLE_PER_USD);
      let leoneSource = 'feed';
      if (isFinite(pinned) && pinned > 0) {
        rates.SLE = pinned;
        leoneSource = 'pinned';
      }
      return { rates, date: json.date || null, source: url, leoneSource, at: Date.now() };
    }
    return null;
  }

  private shape(c: any, stale: boolean) {
    return {
      base: 'USD',
      sle_per_usd: c.rates.SLE || null,
      rates: c.rates,
      currencies: CURRENCIES.filter((x) => c.rates[x.code]),
      leone_source: c.leoneSource,
      date: c.date,
      fetched_at: new Date(c.at).toISOString(),
      stale,
    };
  }

  async rates() {
    const now = Date.now();
    if (this.cache && now - this.cache.at < TTL_MS) return this.shape(this.cache, false);
    const fresh = await this.fetchFresh();
    if (fresh) {
      this.cache = fresh;
      return this.shape(fresh, false);
    }
    if (this.cache) return this.shape(this.cache, true);
    throw new ServiceUnavailableException('Exchange rates are not available right now');
  }

  // Latest price for each crop and price type, with the one before it for the up/down arrow
  async board() {
    return this.ds.query(`
      WITH r AS (
        SELECT crop_type, variety, price_type, price_per_kg, recorded_at,
               ROW_NUMBER() OVER (PARTITION BY lower(crop_type), price_type ORDER BY recorded_at DESC) AS rn
        FROM price_history
        WHERE price_per_kg > 0 AND crop_type IS NOT NULL AND price_type <> 'farmgate'
      )
      SELECT a.crop_type, a.variety, a.price_type, a.price_per_kg, a.recorded_at,
             b.price_per_kg AS previous_price
      FROM r a
      LEFT JOIN r b ON lower(b.crop_type) = lower(a.crop_type) AND b.price_type = a.price_type AND b.rn = 2
      WHERE a.rn = 1
      ORDER BY a.crop_type, a.price_type
    `);
  }
}
