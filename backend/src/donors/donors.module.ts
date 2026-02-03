import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DonorsService } from './donors.service';
import { DonorsController } from './donors.controller';
import { Donor } from './entities/donor.entity';
import { WalletsModule } from '../wallets/wallets.module'; // <--- Import WalletsModule

@Module({
    imports: [
        // Register the Donor entity with TypeORM for this module
        TypeOrmModule.forFeature([Donor]),
        // Import WalletsModule to make WalletsService available via Dependency Injection
        WalletsModule,
    ],
    controllers: [DonorsController],
    providers: [DonorsService],
    exports: [DonorsService], // Export service to be used by AuthModule later
})
export class DonorsModule {}