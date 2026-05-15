import { Module } from '@nestjs/common';
import { BlockchainScannerService } from './blockchain-scanner.service';
import { BlockchainCoreModule } from '../blockchain/blockchain-core.module';

@Module({
  imports: [BlockchainCoreModule],
  providers: [BlockchainScannerService],
  exports: [BlockchainScannerService],
})
export class BlockchainScannerModule {}
