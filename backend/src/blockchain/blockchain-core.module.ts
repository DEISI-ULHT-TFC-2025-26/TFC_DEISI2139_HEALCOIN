import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BlockchainConfigService } from './blockchain-config.service';
import { BlockchainContractFactory } from './blockchain-contract.factory';

@Module({
  imports: [ConfigModule],
  providers: [BlockchainConfigService, BlockchainContractFactory],
  exports: [BlockchainConfigService, BlockchainContractFactory],
})
export class BlockchainCoreModule {}
