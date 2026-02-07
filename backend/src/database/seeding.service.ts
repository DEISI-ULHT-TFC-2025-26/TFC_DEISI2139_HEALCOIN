import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AdminsService } from '../admins/admins.service';
import { Role } from '../auth/roles.enum';

@Injectable()
export class SeedingService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedingService.name);

  constructor(
    private readonly adminsService: AdminsService,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    await this.seedAdminUser();
  }

  private async seedAdminUser() {
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    const adminPassword = this.configService.get<string>('ADMIN_PASSWORD');
    const adminName = this.configService.get<string>('ADMIN_NAME') || 'Admin';

    if (!adminEmail || !adminPassword) {
      this.logger.warn('Skipping Admin Seed: Missing configuration in .env');
      return;
    }

    // Check availability in Admins table
    const existingAdmin = await this.adminsService.findByEmail(adminEmail);
    if (existingAdmin) {
      this.logger.log(`Seed check: Admin user (${adminEmail}) already exists.`);
      return;
    }

    this.logger.log(`Seeding initial Admin user: ${adminEmail}...`);

    try {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);

      await this.adminsService.createAdminSeed({
        name: adminName,
        email: adminEmail,
        password: hashedPassword,
        role: Role.ADMIN,
      });

      this.logger.log('Admin user created successfully via Seed.');
    } catch (error) {
      this.logger.error('Failed to seed admin user', error.stack);
    }
  }
}
