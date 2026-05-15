import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BlockchainConfigService } from './blockchain-config.service';

@Module({
  imports: [ConfigModule],
  providers: [BlockchainConfigService],
  exports: [BlockchainConfigService],
})
export class BlockchainCoreModule {}
