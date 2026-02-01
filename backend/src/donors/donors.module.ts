import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DonorsService } from './donors.service';
import { DonorsController } from './donors.controller';
import { Donor } from './entities/donor.entity';

@Module({
  imports: [
    // Register the Donor entity with TypeORM for this module
    TypeOrmModule.forFeature([Donor]),
  ],
  controllers: [DonorsController],
  providers: [DonorsService],
  exports: [DonorsService], // Export service to be used by AuthModule later
})
export class DonorsModule {}
