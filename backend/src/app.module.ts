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

@Module({
    imports: [
        // 1. Global Configuration
        // Loads environment variables from the .env file (e.g., DB credentials, API keys)
        // 'isGlobal: true' makes ConfigService available everywhere without importing it again.
        ConfigModule.forRoot({
            isGlobal: true,
        }),

        // 2. Database Connection
        // Encapsulates the TypeORM connection logic and settings.
        DatabaseModule,

        // 3. Feature Modules (Domain Logic)

        // Auth: Handles Login, Registration, and JWT Token generation
        AuthModule,

        // Users: Manages Donor profiles and data
        DonorsModule,

        // Blockchain: Handles wallet creation, private key encryption, and address management
        WalletsModule,

        // Organizations: Manages Institutions (beneficiaries) and their contacts
        InstitutionsModule,

        // Fundraising: Manages Campaigns (Smart Contracts) metadata.
        // *IMPORTANT*: Importing this fixes the 'Institution#campaigns' relation error.
        CampaignsModule,

        // Fiscal: Records transactions off-chain for tax purposes (Modelo 25)
        DonationsModule,
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}