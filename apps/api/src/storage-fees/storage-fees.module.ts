import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StorageFee } from './entities/storage-fee.entity';
import { StorageFeesService } from './storage-fees.service';
import { StorageFeesController } from './storage-fees.controller';

@Module({
  imports: [TypeOrmModule.forFeature([StorageFee])],
  controllers: [StorageFeesController],
  providers: [StorageFeesService],
  exports: [StorageFeesService],
})
export class StorageFeesModule {}
