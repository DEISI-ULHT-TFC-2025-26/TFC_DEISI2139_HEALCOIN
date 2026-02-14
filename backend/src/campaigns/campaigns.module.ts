import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CampaignsService } from './campaigns.service';
import { CampaignsController } from './campaigns.controller';
import { Campaign } from './entities/campaign.entity';
import { Institution } from '../institutions/entities/institution.entity';

@Module({
  // Import both Campaign and Institution entities to allow repository injection
  imports: [TypeOrmModule.forFeature([Campaign, Institution])],
  controllers: [CampaignsController],
  providers: [CampaignsService],
  // Export service in case DonationsModule needs to validate campaigns later
  exports: [CampaignsService],
})
export class CampaignsModule {}
