import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseConfig } from './database/database.config';
import { FarmersModule } from './farmers/farmers.module';
import { WarehousesModule } from './warehouses/warehouses.module';
import { IntakeModule } from './intake/intake.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({ useClass: DatabaseConfig }),
    FarmersModule,
    WarehousesModule,
    IntakeModule,
  ],
})
export class AppModule {}
