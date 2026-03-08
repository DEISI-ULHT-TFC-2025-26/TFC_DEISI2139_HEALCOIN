import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DonationsService } from './donations.service';
import { DonationsController } from './donations.controller';
import { Donation } from './entities/donation.entity';
import { Donor } from '../donors/entities/donor.entity';
import { Campaign } from '../campaigns/entities/campaign.entity';
import { WalletsModule } from '../wallets/wallets.module';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { BlockchainScannerModule } from '../blockchain-scanner/blockchain-scanner.module';
import { CampaignsModule } from '../campaigns/campaigns.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Donation, Donor, Campaign]),
    WalletsModule,
    BlockchainModule,
    BlockchainScannerModule,
    CampaignsModule,
  ],
  controllers: [DonationsController],
  providers: [DonationsService],
  exports: [DonationsService],
})
export class DonationsModule {}
