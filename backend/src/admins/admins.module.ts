import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminsService } from './admins.service';
import { AdminsController } from './admins.controller';
import { Admin } from './entities/admin.entity';
import { AuthAccountsModule } from '../auth-accounts/auth-accounts.module';

@Module({
  imports: [
    // This creates the Repository<Admin> provider
    TypeOrmModule.forFeature([Admin]),
    AuthAccountsModule,
  ],
  controllers: [AdminsController],
  providers: [AdminsService],
  // Export Service so AuthModule and DonorsModule can use it
  exports: [AdminsService],
})
export class AdminsModule {}
