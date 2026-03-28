import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { DonorsModule } from './donors/donors.module';
import { WalletsModule } from './wallets/wallets.module';
import { InstitutionsModule } from './institutions/institutions.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { DonationsModule } from './donations/donations.module';
import { SeedingService } from './database/seeding.service';
import { AdminsModule } from './admins/admins.module';
import { FiscalModule } from './fiscal/fiscal.module';
import { BlockchainModule } from './blockchain/blockchain.module';
import { BlockchainWriterModule } from './blockchain-writer/blockchain-writer.module';
import { DepositsModule } from './deposits/deposits.module';
import { AuthAccountsModule } from './auth-accounts/auth-accounts.module';

@Module({
  imports: [
    // 1. Global Configuration
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // 2. Database Connection
    DatabaseModule,

    // 3. Feature Modules
    AuthModule,
    DonorsModule,
    WalletsModule,
    InstitutionsModule,
    CampaignsModule,
    DonationsModule,
    AdminsModule,
    FiscalModule,
    BlockchainModule,
    BlockchainWriterModule,
    DepositsModule,
    AuthAccountsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    SeedingService, // Registered here to ensure Admin seeding runs on bootstrap
  ],
})
export class AppModule {}
