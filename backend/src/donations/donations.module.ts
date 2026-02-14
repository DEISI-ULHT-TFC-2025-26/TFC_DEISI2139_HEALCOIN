import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DonationsService } from './donations.service';
import { DonationsController } from './donations.controller';
import { Donation } from './entities/donation.entity';
import { Donor } from '../donors/entities/donor.entity';
import { Campaign } from '../campaigns/entities/campaign.entity';

@Module({
  // Import all 3 entities involved in a donation transaction
  imports: [TypeOrmModule.forFeature([Donation, Donor, Campaign])],
  controllers: [DonationsController],
  providers: [DonationsService],
  // Export service for use in other modules (e.g., Fiscal or Analytics)
  exports: [DonationsService],
})
export class DonationsModule {}
