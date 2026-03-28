import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DonorsService } from './donors.service';
import { DonorsController } from './donors.controller';
import { Donor } from './entities/donor.entity';
import { WalletsModule } from '../wallets/wallets.module';
import { BlockchainScannerModule } from '../blockchain-scanner/blockchain-scanner.module';
import { AuthAccountsModule } from '../auth-accounts/auth-accounts.module';

@Module({
  imports: [
    // Register the Donor entity with TypeORM
    TypeOrmModule.forFeature([Donor]),

    // Import WalletsModule to make WalletsService available
    WalletsModule,
    AuthAccountsModule,
    BlockchainScannerModule,
  ],
  controllers: [DonorsController],
  providers: [DonorsService],
  exports: [DonorsService],
})
export class DonorsModule {}
