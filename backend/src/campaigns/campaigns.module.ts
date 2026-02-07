import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
//import { CampaignsService } from './campaigns.service';
//import { CampaignsController } from './campaigns.controller';
import { Campaign } from './entities/campaign.entity';

@Module({
    // Register the Campaign entity with TypeORM to enable Repository injection
    imports: [TypeOrmModule.forFeature([Campaign])],
    //controllers: [CampaignsController],
    //providers: [CampaignsService],
    // Export Service if other modules need to find campaigns (e.g., DonationsModule)
    //exports: [CampaignsService],
})
export class CampaignsModule {}