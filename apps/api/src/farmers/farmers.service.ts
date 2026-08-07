import { Injectable, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Farmer } from './entities/farmer.entity';
import { CreateFarmerDto } from './dto/create-farmer.dto';
import { UpdateFarmerDto } from './dto/update-farmer.dto';

@Injectable()
export class FarmersService {
  constructor(
    @InjectRepository(Farmer)
    private readonly farmerRepository: Repository<Farmer>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll() {
    return this.farmerRepository.find({ order: { createdAt: 'DESC' } as any });
  }

  async findOne(id: string) {
    const farmer = await this.farmerRepository.findOne({ where: { id } as any });
    if (!farmer) throw new NotFoundException('Farmer not found');
    return farmer;
  }

  async create(dto: CreateFarmerDto) {
    const farmer = this.farmerRepository.create(dto as any);
    return this.farmerRepository.save(farmer);
  }

  async update(id: string, dto: UpdateFarmerDto) {
    await this.farmerRepository.update(id, dto as any);
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.farmerRepository.delete(id);
    return { deleted: true };
  }

  private createToken(farmer: any): string {
    return Buffer.from(JSON.stringify({
      sub: farmer.id,
      phone: farmer.phoneNumber,
      type: 'FARMER',
      iat: Date.now(),
    })).toString('base64');
  }

  async register(dto: any) {
    const existingPhone = await this.farmerRepository.findOne({ where: { phoneNumber: dto.phoneNumber } as any });
    const existingId = await this.farmerRepository.findOne({ where: { nationalId: dto.nationalId } as any });
    if (existingPhone || existingId) {
      throw new Error('Phone number or National ID already registered');
    }

    const farmerData: any = {
      firstName: dto.firstName,
      lastName: dto.lastName,
      nationalId: dto.nationalId,
      phoneNumber: dto.phoneNumber,
      email: dto.email || null,
      district: dto.district,
      chiefdom: dto.chiefdom,
      village: dto.village,
      pin: dto.pin,
      idCardImage: dto.idCardBase64 || null,
    };

    const farmer = this.farmerRepository.create(farmerData);
    const saved = await this.farmerRepository.save(farmer);
    const token = this.createToken(saved);
    const { pin, idCardImage, ...result } = saved as any;
    return { token, farmer: result };
  }

  async login(dto: any) {
    const farmer = await this.farmerRepository.findOne({
      where: { phoneNumber: dto.phoneNumber, pin: dto.pin } as any
    });
    if (!farmer) throw new UnauthorizedException('Invalid phone or PIN');

    const token = this.createToken(farmer);
    const { pin, idCardImage, ...result } = farmer as any;
    return { token, farmer: result };
  }

  async getMe(token: string) {
    try {
      const payload = JSON.parse(Buffer.from(token, 'base64').toString());
      const farmer = await this.farmerRepository.findOne({ where: { id: payload.sub } as any });
      if (!farmer) throw new UnauthorizedException();
      const { pin, idCardImage, ...result } = farmer as any;
      return result;
    } catch {
      throw new UnauthorizedException();
    }
  }

  async getMyReceipts(token: string) {
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    return this.dataSource.query(`
      SELECT ir.*, w.warehouse_name
      FROM intake_receipts ir
      JOIN warehouses w ON w.id = ir.warehouse_id
      WHERE ir.farmer_id = $1
      ORDER BY ir.created_at DESC
    `, [payload.sub]);
  }

  async getMyBalance(token: string) {
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    const result = await this.dataSource.query(`
      SELECT
        COUNT(*) as total_receipts,
        COALESCE(SUM(net_weight_kg), 0) as total_stock_kg,
        COALESCE(SUM(gross_value), 0) as total_value,
        COALESCE(SUM(advance_amount), 0) as total_paid,
        COALESCE(SUM(balance_amount), 0) as total_balance
      FROM intake_receipts
      WHERE farmer_id = $1
    `, [payload.sub]);
    return result[0];
  }
}
