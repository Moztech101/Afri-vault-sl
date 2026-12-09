import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PriceHistory } from './entities/price-history.entity';

@Injectable()
export class PriceHistoryService {
  constructor(
    @InjectRepository(PriceHistory)
    private readonly repo: Repository<PriceHistory>
  ) {}

  async getPriceTrends(cropType?: string, adminId?: string) {
    const pub = await this.onlyWholesale(adminId);
    // Build the WHERE clause safely: first condition gets WHERE, the rest get AND
    const buildWhere = (priceType: string) => {
      const conditions: string[] = [`price_type = '${priceType}'`];
      const params: any[] = [];
      if (cropType) {
        params.push(cropType);
        conditions.push(`crop_type = $${params.length}`);
      }
      return { where: `WHERE ${conditions.join(' AND ')}`, params };
    };

    const fg = buildWhere('farmgate');
    const farmgate = pub ? [] : await this.repo.query(
      `SELECT crop_type,
              DATE(recorded_at) as date,
              ROUND(AVG(price_per_kg)::numeric, 2) as avg_price,
              MIN(price_per_kg) as min_price,
              MAX(price_per_kg) as max_price
       FROM price_history
       ${fg.where}
       GROUP BY crop_type, DATE(recorded_at)
       ORDER BY date DESC
       LIMIT 30`,
      fg.params
    );

    const wh = buildWhere('wholesale');
    const wholesale = await this.repo.query(
      `SELECT crop_type,
              DATE(recorded_at) as date,
              ROUND(AVG(price_per_kg)::numeric, 2) as avg_price
       FROM price_history
       ${wh.where}
       GROUP BY crop_type, DATE(recorded_at)
       ORDER BY date DESC
       LIMIT 30`,
      wh.params
    );

    return { farmgate, wholesale };
  }

  // Farmgate (what farmers are paid) is private. Only a signed-in admin sees it.
  private async onlyWholesale(adminId?: string) {
    if (!adminId) return true;
    const rows = await this.repo.query(`SELECT id FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    return rows.length === 0;
  }

  async getCurrentPrices(adminId?: string) {
    const pub = await this.onlyWholesale(adminId);
    return this.repo.query(`
      SELECT DISTINCT ON (crop_type)
             crop_type,
             variety,
             price_per_kg,
             price_type,
             recorded_at
      FROM price_history
      ${pub ? "WHERE price_type <> 'farmgate'" : ''}
      ORDER BY crop_type, recorded_at DESC
    `);
  }

  async getPriceChange(adminId?: string) {
    const pub = await this.onlyWholesale(adminId);
    return this.repo.query(`
      WITH latest_two AS (
        SELECT crop_type, price_per_kg, recorded_at,
               ROW_NUMBER() OVER (PARTITION BY crop_type ORDER BY recorded_at DESC) as rn
        FROM price_history
        ${pub ? "WHERE price_type <> 'farmgate'" : ''}
      )
      SELECT l1.crop_type,
             l1.price_per_kg as current_price,
             l2.price_per_kg as prev_price,
             CASE
               WHEN l2.price_per_kg > 0
               THEN ROUND(((l1.price_per_kg - l2.price_per_kg) / l2.price_per_kg * 100)::numeric, 2)
               ELSE 0
             END as change_percent
      FROM latest_two l1
      LEFT JOIN latest_two l2 ON l1.crop_type = l2.crop_type AND l2.rn = 2
      WHERE l1.rn = 1 AND l2.price_per_kg IS NOT NULL
      ORDER BY l1.crop_type
    `);
  }
}
