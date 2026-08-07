import { UnauthorizedException } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Farmer } from './entities/farmer.entity';
import { CreateFarmerDto } from './dto/create-farmer.dto';

@Injectable()
export class FarmersService {
  constructor(
    @InjectRepository(Farmer)
    private farmerRepo: Repository<Farmer>,
  ) {}

  async findAll(): Promise<Farmer[]> {
    return this.farmerRepo.find();
  }

  async findOne(id: string): Promise<Farmer> {
    return this.farmerRepo.findOne({ where: { id } });
  }

  async create(createFarmerDto: CreateFarmerDto): Promise<Farmer> {
    const farmer = this.farmerRepo.create(createFarmerDto);
    return this.farmerRepo.save(farmer);
  }
  private createToken(farmer: any): string {
    return Buffer.from(JSON.stringify({
      sub: farmer.id,
      phone: farmer.phoneNumber,
      type: 'FARMER',
      iat: Date.now(),
    })).toString('base64');
  }

  async register(dto: RegisterFarmerDto) {
    const existing = await this.farmerRepository.findOne({
      where: [{ phoneNumber: dto.phoneNumber }, { nationalId: dto.nationalId }],
    });
    if (existing) {
      throw new Error('Phone number or National ID already registered');
    }
    
    const farmer = this.farmerRepository.create({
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
    });
    
    const saved = await this.farmerRepository.save(farmer);
    const token = this.createToken(saved);
    const { pin, idCardImage, ...result } = saved;
    return { token, farmer: result };
  }

  async login(dto: FarmerLoginDto) {
    const farmer = await this.farmerRepository.findOne({
      where: { phoneNumber: dto.phoneNumber, pin: dto.pin },
    });
    if (!farmer) throw new UnauthorizedException('Invalid phone or PIN');
    
    const token = this.createToken(farmer);
    const { pin, idCardImage, ...result } = farmer;
    return { token, farmer: result };
  }

  async getMe(token: string) {
    try {
      const payload = JSON.parse(Buffer.from(token, 'base64').toString());
      const farmer = await this.farmerRepository.findOne({ where: { id: payload.sub } });
      if (!farmer) throw new UnauthorizedException();
      const { pin, idCardImage, ...result } = farmer;
      return result;
    } catch {
      throw new UnauthorizedException();
    }
  }

  async getMyReceipts(token: string) {
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    return this.dataSource.query(`
      SELECT ir.*, w.warehouse_name, w.district as warehouse_district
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
