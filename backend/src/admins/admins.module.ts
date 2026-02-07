import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminsService } from './admins.service';
import { AdminsController } from './admins.controller';
import { Admin } from './entities/admin.entity';

@Module({
  imports: [
    // This creates the Repository<Admin> provider
    TypeOrmModule.forFeature([Admin]),
  ],
  controllers: [AdminsController],
  providers: [AdminsService],
  // Export Service so AuthModule and DonorsModule can use it
  exports: [AdminsService],
})
export class AdminsModule {}
