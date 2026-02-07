import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
//import { InstitutionsService } from './institutions.service';
//import { InstitutionsController } from './institutions.controller';
import { Institution } from './entities/institution.entity';

@Module({
    // Register the Institution entity with TypeORM to enable Repository injection
    imports: [TypeOrmModule.forFeature([Institution])],

    //controllers: [InstitutionsController],

    //providers: [InstitutionsService],

    // Export the Service so other modules (like CampaignsModule) can verify
    // institution existence or fetch institution data.
    //exports: [InstitutionsService],
})
export class InstitutionsModule {}