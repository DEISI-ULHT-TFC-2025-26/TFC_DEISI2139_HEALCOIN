import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DonorsService } from './donors.service';
import { DonorsController } from './donors.controller';
import { Donor } from './entities/donor.entity';
import { WalletsModule } from '../wallets/wallets.module';
import { AdminsModule } from '../admins/admins.module';
import { BlockchainScannerModule } from '../blockchain-scanner/blockchain-scanner.module';

@Module({
  imports: [
    // Register the Donor entity with TypeORM
    TypeOrmModule.forFeature([Donor]),

    // Import WalletsModule to make WalletsService available
    WalletsModule,

    // Import AdminsModule so DonorsService can use AdminsService (for email checks)
    AdminsModule,
    BlockchainScannerModule,
  ],
  controllers: [DonorsController],
  providers: [DonorsService],
  exports: [DonorsService],
})
export class DonorsModule {}
