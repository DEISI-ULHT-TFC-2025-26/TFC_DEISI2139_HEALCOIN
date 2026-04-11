import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminsService } from './admins.service';
import { AdminsController } from './admins.controller';
import { Admin } from './entities/admin.entity';
import { AuthAccountsModule } from '../auth-accounts/auth-accounts.module';
import { DonorsModule } from '../donors/donors.module';
import { InstitutionsModule } from '../institutions/institutions.module';
import { DepositsModule } from '../deposits/deposits.module';
import { CampaignsModule } from '../campaigns/campaigns.module';

@Module({
  imports: [
    // This creates the Repository<Admin> provider
    TypeOrmModule.forFeature([Admin]),
    AuthAccountsModule,
    DonorsModule,
    InstitutionsModule,
    DepositsModule,
    CampaignsModule
  ],
  controllers: [AdminsController],
  providers: [AdminsService],
  // Export Service so AuthModule and DonorsModule can use it
  exports: [AdminsService],
})
export class AdminsModule {}
