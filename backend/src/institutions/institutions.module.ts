import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InstitutionsService } from './institutions.service';
import { InstitutionsController } from './institutions.controller';
import { Institution } from './entities/institution.entity';
import { Contact } from '../contacts/entities/contact.entity';
import { AuthAccountsModule } from '../auth-accounts/auth-accounts.module';

@Module({
  imports: [
    // Register Institution and Contact entities to resolve relationships
    TypeOrmModule.forFeature([Institution, Contact]),
    AuthAccountsModule,
  ],
  controllers: [InstitutionsController],
  providers: [InstitutionsService],
  exports: [InstitutionsService],
})
export class InstitutionsModule {}
