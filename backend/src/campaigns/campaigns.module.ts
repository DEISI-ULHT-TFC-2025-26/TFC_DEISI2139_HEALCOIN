import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CampaignsService } from './campaigns.service';
import { CampaignsController } from './campaigns.controller';
import { Campaign } from './entities/campaign.entity';
import { Institution } from '../institutions/entities/institution.entity';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { Donation } from '../donations/entities/donation.entity';
import { ValidationStrategyFactory } from './strategies/validation-strategy.factory';
import { AutoGoalStrategy } from './strategies/implementations/auto-goal.strategy';
import { ManualAdminStrategy } from './strategies/implementations/manual-admin.strategy';
import { LockService } from './lock.service';
import { CampaignDocument } from './entities/campaign-document.entity';
import { CampaignReview } from './entities/campaign-review.entity';
import { CampaignOnchainAudit } from './entities/campaign-onchain-audit.entity';

@Module({
  imports: [
    // Registers repositories for Campaign, Institution and Donation entities
    TypeOrmModule.forFeature([
      Campaign,
      Institution,
      Donation,
      CampaignDocument,
      CampaignReview,
      CampaignOnchainAudit,
    ]),
    // Imports BlockchainModule to allow usage of BlockchainService
    BlockchainModule,
  ],
  controllers: [CampaignsController],
  providers: [
    CampaignsService,
    LockService,
    ValidationStrategyFactory,
    AutoGoalStrategy,
    ManualAdminStrategy,
  ],
  exports: [CampaignsService, LockService],
})
export class CampaignsModule {}
