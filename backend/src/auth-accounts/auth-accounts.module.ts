import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthAccountsService } from './auth-accounts.service';
import { AuthAccount } from './entities/auth-account.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AuthAccount])],
  providers: [AuthAccountsService],
  exports: [AuthAccountsService],
})
export class AuthAccountsModule {}
