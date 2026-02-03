import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletsService } from './wallets.service';
//import { WalletsController } from './wallets.controller';
import { Wallet } from './entities/wallet.entity';

@Module({
    // Register the Wallet entity with TypeORM to enable Repository injection
    imports: [TypeOrmModule.forFeature([Wallet])],

    // controllers: [WalletsController], // Controllers are optional if this is a purely internal service

    // Register the business logic service
    providers: [WalletsService],

    // EXPORT the service so other modules (e.g., DonorsModule) can inject and use WalletsService
    exports: [WalletsService],
})
export class WalletsModule {}