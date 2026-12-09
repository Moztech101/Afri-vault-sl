import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class MarketService {
  constructor(private readonly ds: DataSource) {}

  private async requireAdmin(id?: string) {
    if (!id) throw new UnauthorizedException('Admin login required');
    const rows = await this.ds.query(`SELECT id FROM admins WHERE id::text = $1 LIMIT 1`, [id]);
    if (!rows.length) throw new UnauthorizedException('Admin login required');
  }

  // Latest price for each crop + variety + type, with the previous price for comparison
  async board(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(`
      WITH ranked AS (
        SELECT id, crop_type, variety, price_type, price_per_kg, source, recorded_at,
          ROW_NUMBER() OVER (PARTITION BY crop_type, COALESCE(variety,''), price_type ORDER BY recorded_at DESC) AS rn,
          LEAD(price_per_kg) OVER (PARTITION BY crop_type, COALESCE(variety,''), price_type ORDER BY recorded_at DESC) AS previous_price
        FROM price_history
      )
      SELECT id, crop_type, variety, price_type, price_per_kg, previous_price, source, recorded_at
      FROM ranked WHERE rn = 1
      ORDER BY crop_type, price_type
    `);
  }

  // The 50 most recent entries (so staff can spot and remove mistakes)
  async recent(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(`
      SELECT id, crop_type, variety, price_type, price_per_kg, source, recorded_at
      FROM price_history ORDER BY recorded_at DESC LIMIT 50
    `);
  }

  async add(adminId: string | undefined, body: any) {
    await this.requireAdmin(adminId);

    const crop = String(body?.cropType ?? '').trim();
    const variety = String(body?.variety ?? '').trim() || null;
    const grade = String(body?.grade ?? '').trim() || null;
    const market = String(body?.marketLocation ?? '').trim() || null;
    const priceType = String(body?.priceType ?? '').trim().toLowerCase();
    const price = Number(body?.pricePerKg);

    if (!crop) throw new BadRequestException('Crop is required');
    if (!['farmgate', 'wholesale'].includes(priceType))
      throw new BadRequestException('Price type must be farmgate or wholesale');
    if (!isFinite(price) || price <= 0 || price > 100000000)
      throw new BadRequestException('Enter a valid price per kg');

    const hist = await this.ds.query(
      `INSERT INTO price_history (id, crop_type, variety, price_per_kg, price_type, source, recorded_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, 'admin', NOW()) RETURNING *`,
      [crop, variety, price, priceType],
    );

    // Keep the older board table in step so other pages that read it stay correct
    await this.ds.query(
      `INSERT INTO prices (id, crop_type, variety, grade, price_per_kg, market_location, date, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, CURRENT_DATE, NOW())`,
      [crop, variety, grade, price, market],
    );

    return hist[0];
  }

  async remove(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    await this.ds.query(`DELETE FROM price_history WHERE id::text = $1`, [id]);
    return { ok: true };
  }
}
