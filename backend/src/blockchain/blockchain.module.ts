import { Module } from '@nestjs/common';
import { BlockchainService } from './blockchain.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule], // Required to access .env variables
  providers: [BlockchainService],
  exports: [BlockchainService], // REQUIRED: Makes the service available to other modules
})
export class BlockchainModule {}
