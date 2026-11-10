import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class ReviewService {
  constructor(private readonly ds: DataSource) {}

  // ---------- who is asking ----------

  private async requireAdmin(adminId?: string) {
    if (!adminId) throw new ForbiddenException('Admin sign-in required');
    const rows = await this.ds.query(`SELECT id FROM admins WHERE id::text = $1 LIMIT 1`, [String(adminId)]);
    if (!rows.length) throw new ForbiddenException('Admin sign-in required');
  }

  private async requireAgent(agentId?: string) {
    if (!agentId) throw new ForbiddenException('Agent sign-in required');
    const rows = await this.ds.query(
      `SELECT id FROM agents WHERE id::text = $1 AND status = 'active' LIMIT 1`,
      [String(agentId)],
    );
    if (!rows.length) throw new ForbiddenException('Agent account is not active');
  }

  // ---------- admin: farmers ----------

  // List with no photos (they are large). Only yes/no flags.
  async adminFarmers(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(
      `SELECT f.id, f.full_name, f.phone, f.location, f.farm_size, f.id_number, f.status, f.created_at,
              (f.photo_url IS NOT NULL AND f.photo_url <> '') AS has_photo,
              (f.id_photo_url IS NOT NULL AND f.id_photo_url <> '') AS has_id_photo,
              a.full_name AS agent_name
       FROM farmers f
       LEFT JOIN agents a ON a.id::text = f.registered_by::text
       ORDER BY f.created_at DESC
       LIMIT 1000`,
    );
  }

  // One farmer with both photos, for vetting. Never returns the PIN.
  async adminFarmerProfile(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    const rows = await this.ds.query(
      `SELECT f.id, f.full_name, f.phone, f.location, f.farm_size, f.id_number, f.status, f.created_at,
              f.photo_url, f.id_photo_url,
              a.full_name AS agent_name, a.phone AS agent_phone, a.district AS agent_district
       FROM farmers f
       LEFT JOIN agents a ON a.id::text = f.registered_by::text
       WHERE f.id::text = $1
       LIMIT 1`,
      [String(id)],
    );
    if (!rows.length) throw new NotFoundException('Farmer not found');

    const receipts = await this.ds.query(
      `SELECT id, receipt_number, crop_type, net_weight_kg, total_value, created_at
       FROM intake_receipts
       WHERE farmer_id::text = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [String(id)],
    );
    return { ...rows[0], receipts };
  }

  // ---------- admin: receipts ----------

  async adminReceipts(adminId?: string) {
    await this.requireAdmin(adminId);
    return this.ds.query(
      `SELECT r.id, r.receipt_number, r.crop_type, r.variety, r.net_weight_kg, r.price_per_kg, r.total_value,
              r.quality_grade, r.moisture_level, r.notes, r.created_at,
              CASE WHEN jsonb_typeof(r.crop_images) = 'array' THEN jsonb_array_length(r.crop_images) ELSE 0 END AS photo_count,
              f.full_name AS farmer_name, f.phone AS farmer_phone,
              w.warehouse_name,
              a.full_name AS agent_name
       FROM intake_receipts r
       LEFT JOIN farmers f ON f.id::text = r.farmer_id::text
       LEFT JOIN warehouses w ON w.id::text = r.warehouse_id::text
       LEFT JOIN agents a ON a.id::text = r.created_by::text
       ORDER BY r.created_at DESC
       LIMIT 1000`,
    );
  }

  // One receipt with its crop photos
  async adminReceiptPhotos(adminId: string | undefined, id: string) {
    await this.requireAdmin(adminId);
    const rows = await this.ds.query(
      `SELECT id, receipt_number, crop_images FROM intake_receipts WHERE id::text = $1 LIMIT 1`,
      [String(id)],
    );
    if (!rows.length) throw new NotFoundException('Receipt not found');
    const imgs = rows[0].crop_images;
    return { id: rows[0].id, receipt_number: rows[0].receipt_number, images: Array.isArray(imgs) ? imgs : [] };
  }

  // ---------- agent: their own archive ----------

  async agentFarmers(agentId?: string) {
    await this.requireAgent(agentId);
    return this.ds.query(
      `SELECT f.id, f.full_name, f.phone, f.location, f.farm_size, f.id_number, f.status, f.created_at,
              (f.photo_url IS NOT NULL AND f.photo_url <> '') AS has_photo,
              (f.id_photo_url IS NOT NULL AND f.id_photo_url <> '') AS has_id_photo,
              (SELECT COUNT(*)::int FROM intake_receipts r WHERE r.farmer_id::text = f.id::text) AS receipt_count
       FROM farmers f
       WHERE f.registered_by::text = $1
       ORDER BY f.created_at DESC
       LIMIT 500`,
      [String(agentId)],
    );
  }

  async agentReceipts(agentId?: string) {
    await this.requireAgent(agentId);
    return this.ds.query(
      `SELECT r.id, r.receipt_number, r.crop_type, r.net_weight_kg, r.price_per_kg, r.total_value,
              r.quality_grade, r.created_at, f.full_name AS farmer_name
       FROM intake_receipts r
       LEFT JOIN farmers f ON f.id::text = r.farmer_id::text
       WHERE r.created_by::text = $1
       ORDER BY r.created_at DESC
       LIMIT 500`,
      [String(agentId)],
    );
  }
}
