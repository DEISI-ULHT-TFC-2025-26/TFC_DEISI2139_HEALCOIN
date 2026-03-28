import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdminsService } from '../admins/admins.service';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';

@Injectable()
export class SeedingService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedingService.name);

  constructor(
    private readonly adminsService: AdminsService,
    private readonly authAccountsService: AuthAccountsService,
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

    const existingAccount =
      await this.authAccountsService.findByEmail(adminEmail);
    if (existingAccount) {
      this.logger.log(`Seed check: Admin user (${adminEmail}) already exists.`);
      return;
    }

    this.logger.log(`Seeding initial Admin user: ${adminEmail}...`);

    try {
      await this.adminsService.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
      });

      this.logger.log('Admin user created successfully via Seed.');
    } catch (error: unknown) {
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error('Failed to seed admin user', stack);
    }
  }
}
