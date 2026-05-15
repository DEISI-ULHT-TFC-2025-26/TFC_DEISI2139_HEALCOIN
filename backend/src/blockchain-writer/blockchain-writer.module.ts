import { Module } from '@nestjs/common';
import { BlockchainWriterService } from './blockchain-writer.service';
import { BlockchainCoreModule } from '../blockchain/blockchain-core.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule, BlockchainCoreModule],
  providers: [BlockchainWriterService],
  exports: [BlockchainWriterService],
})
export class BlockchainWriterModule {}
