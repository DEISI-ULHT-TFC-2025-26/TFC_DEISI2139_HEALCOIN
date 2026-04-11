import { Module } from '@nestjs/common';
import { BlockchainService } from './blockchain.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GasSponsorshipLimit } from './entities/gas-sponsorship-limit.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GasSponsorshipLimit]), ConfigModule], // Required to access .env variables
  providers: [BlockchainService],
  exports: [BlockchainService], // REQUIRED: Makes the service available to other modules
})
export class BlockchainModule {}
