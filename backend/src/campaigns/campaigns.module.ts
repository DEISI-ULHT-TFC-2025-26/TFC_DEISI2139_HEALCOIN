import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CampaignsService } from './campaigns.service';
import { CampaignsController } from './campaigns.controller';
import { Campaign } from './entities/campaign.entity';
import { Institution } from '../institutions/entities/institution.entity';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { Donation } from '../donations/entities/donation.entity';

@Module({
  imports: [
    // Registers repositories for Campaign, Institution and Donation entities
    TypeOrmModule.forFeature([Campaign, Institution, Donation]),
    // Imports BlockchainModule to allow usage of BlockchainService
    BlockchainModule,
  ],
  controllers: [CampaignsController],
  providers: [CampaignsService],
  exports: [CampaignsService],
})
export class CampaignsModule {}
