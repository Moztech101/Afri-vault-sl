import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmOptionsFactory, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Farmer } from '../farmers/entities/farmer.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { IntakeReceipt } from '../intake/entities/intake-receipt.entity';
import { GradeTier } from '../intake/entities/grade-tier.entity';
import { CropType } from '../intake/entities/crop-type.entity';
import { LedgerAccount } from '../finance/entities/ledger-account.entity';
import { FinancialLedger } from '../finance/entities/financial-ledger.entity';
import { MomoTransaction } from '../momo/entities/momo-transaction.entity';
import { CollateralRegistration } from '../collateral/entities/collateral-registration.entity';
import { Agent } from '../auth/entities/agent.entity';
import { District } from '../common/entities/district.entity';
import { Chiefdom } from '../common/entities/chiefdom.entity';
import { Village } from '../common/entities/village.entity';

@Injectable()
export class DatabaseConfig implements TypeOrmOptionsFactory {
  constructor(private configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    const isNeon = this.configService.get('DATABASE_URL', '').includes('neon.tech');
    const isProduction = this.configService.get('NODE_ENV') === 'production';

    return {
      type: 'postgres',
      url: this.configService.get('DATABASE_URL'),
      // Neon serverless config
      ...(isNeon && {
        ssl: { rejectUnauthorized: false },
        extra: {
          max: 10, // Connection pool size for serverless
          idle_timeout: 20,
          connect_timeout: 10,
        },
      }),
      entities: [
        Farmer, Warehouse, IntakeReceipt, GradeTier, CropType,
        LedgerAccount, FinancialLedger, MomoTransaction,
        CollateralRegistration, Agent, District, Chiefdom, Village,
      ],
      synchronize: !isProduction, // Auto-sync in dev only
      logging: !isProduction,
      migrations: [__dirname + '/migrations/*{.ts,.js}'],
      migrationsRun: isProduction,
    };
  }
}
