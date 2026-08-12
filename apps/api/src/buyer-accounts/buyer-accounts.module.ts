import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BuyerAccount } from './entities/buyer-account.entity';
import { BuyerAccountsService } from './buyer-accounts.service';
import { BuyerAccountsController } from './buyer-accounts.controller';

@Module({
  imports: [TypeOrmModule.forFeature([BuyerAccount])],
  controllers: [BuyerAccountsController],
  providers: [BuyerAccountsService],
  exports: [BuyerAccountsService],
})
export class BuyerAccountsModule {}
