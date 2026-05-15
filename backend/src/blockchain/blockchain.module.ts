import { Module } from '@nestjs/common';
import { BlockchainService } from './blockchain.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GasSponsorshipLimit } from './entities/gas-sponsorship-limit.entity';
import { BlockchainCoreModule } from './blockchain-core.module';
import { GasSponsorshipService } from './gas-sponsorship.service';
import { DonationChainService } from './donation-chain.service';
import { CampaignLifecycleChainService } from './campaign-lifecycle-chain.service';
import { BlockchainErrorMapper } from './blockchain-error.mapper';

@Module({
  imports: [
    TypeOrmModule.forFeature([GasSponsorshipLimit]),
    ConfigModule,
    BlockchainCoreModule,
  ], // Required to access .env variables and shared blockchain config
  providers: [
    BlockchainService,
    GasSponsorshipService,
    DonationChainService,
    CampaignLifecycleChainService,
    BlockchainErrorMapper,
  ],
  exports: [BlockchainService, BlockchainCoreModule], // REQUIRED: Makes the service available to other modules
})
export class BlockchainModule {}
