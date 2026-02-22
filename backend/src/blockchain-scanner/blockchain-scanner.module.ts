import { Module } from '@nestjs/common';
import { BlockchainScannerService } from './blockchain-scanner.service';

@Module({
  providers: [BlockchainScannerService],
  exports: [BlockchainScannerService],
})
export class BlockchainScannerModule {}
