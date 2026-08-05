import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmOptionsFactory, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Farmer } from '../farmers/entities/farmer.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { IntakeReceipt } from '../intake/entities/intake-receipt.entity';

@Injectable()
export class DatabaseConfig implements TypeOrmOptionsFactory {
  constructor(private configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    return {
      type: 'postgres',
      url: this.configService.get('DATABASE_URL'),
      ssl: true,
      extra: {
        ssl: {
          rejectUnauthorized: false,
        },
      },
      entities: [Farmer, Warehouse, IntakeReceipt],
      synchronize: false,
      logging: true,
    };
  }
}
