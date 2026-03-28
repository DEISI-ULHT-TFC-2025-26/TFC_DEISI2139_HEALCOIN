import { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { AdminsController } from '../src/admins/admins.controller';
import { AdminsService } from '../src/admins/admins.service';
import { DonorsController } from '../src/donors/donors.controller';
import { DonorsService } from '../src/donors/donors.service';
import { InstitutionsController } from '../src/institutions/institutions.controller';
import { InstitutionsService } from '../src/institutions/institutions.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { RolesGuard } from '../src/auth/roles.guard';
import { Role } from '../src/auth/roles.enum';
import { BlockchainScannerService } from '../src/blockchain-scanner/blockchain-scanner.service';

interface AccountRecord {
  accountId: string;
  profileId: string;
  email: string;
  password: string;
  role: Role;
}

interface ProfileRecord {
  id: string;
  email: string;
  role: Role;
  name?: string;
  firstName?: string;
  lastName?: string;
  fiscalId?: string;
}

describe('Auth register/login by role (e2e)', () => {
  let app: INestApplication<App>;

  const accounts: AccountRecord[] = [];
  const admins: ProfileRecord[] = [];
  const donors: ProfileRecord[] = [];
  const institutions: ProfileRecord[] = [];

  const tokenByRole: Record<Role, string> = {
    [Role.ADMIN]: 'admin-token',
    [Role.DONOR]: 'donor-token',
    [Role.INSTITUTION]: 'institution-token',
  };

  beforeEach(async () => {
    accounts.length = 0;
    admins.length = 0;
    donors.length = 0;
    institutions.length = 0;

    const bootstrapAdmin: ProfileRecord = {
      id: 'admin-1',
      email: 'bootstrap@healcoin.com',
      role: Role.ADMIN,
      name: 'Bootstrap Admin',
    };

    admins.push(bootstrapAdmin);

    accounts.push({
      accountId: 'account-1',
      profileId: bootstrapAdmin.id,
      email: bootstrapAdmin.email,
      password: 'Admin123!',
      role: Role.ADMIN,
    });

    const mockAuthService = {
      validateUser: jest.fn(async (email: string, password: string) => {
        const account = accounts.find(
          (a) => a.email === email && a.password === password,
        );

        if (!account) {
          return null;
        }

        return {
          id: account.profileId,
          email: account.email,
          role: account.role,
          accountId: account.accountId,
        };
      }),
      login: jest.fn(async (user: { role: Role }) => {
        return {
          access_token: tokenByRole[user.role],
        };
      }),
    };

    const mockAdminsService = {
      create: jest.fn(async (dto: { email: string; name: string; password: string }) => {
        const id = `admin-${admins.length + 1}`;
        const profile: ProfileRecord = {
          id,
          email: dto.email,
          role: Role.ADMIN,
          name: dto.name,
        };

        admins.push(profile);
        accounts.push({
          accountId: `account-${accounts.length + 1}`,
          profileId: id,
          email: dto.email,
          password: dto.password,
          role: Role.ADMIN,
        });

        return profile;
      }),
      findAll: jest.fn(async () => admins),
      findOne: jest.fn(async (id: string) => {
        const admin = admins.find((a) => a.id === id);
        if (!admin) {
          throw new Error('Admin not found');
        }
        return admin;
      }),
    };

    const mockDonorsService = {
      create: jest.fn(
        async (dto: {
          email: string;
          firstName: string;
          lastName: string;
          fiscalId: string;
          password: string;
        }) => {
          const id = `donor-${donors.length + 1}`;
          const profile: ProfileRecord = {
            id,
            email: dto.email,
            role: Role.DONOR,
            firstName: dto.firstName,
            lastName: dto.lastName,
            fiscalId: dto.fiscalId,
          };

          donors.push(profile);
          accounts.push({
            accountId: `account-${accounts.length + 1}`,
            profileId: id,
            email: dto.email,
            password: dto.password,
            role: Role.DONOR,
          });

          return profile;
        },
      ),
      findAll: jest.fn(async () => donors),
      findOne: jest.fn(async (id: string) => {
        const donor = donors.find((d) => d.id === id);
        if (!donor) {
          throw new Error('Donor not found');
        }
        return donor;
      }),
      getWalletByDonorId: jest.fn(),
    };

    const mockInstitutionsService = {
      create: jest.fn(
        async (dto: {
          email: string;
          name: string;
          fiscalId: string;
          password: string;
        }) => {
          const id = `institution-${institutions.length + 1}`;
          const profile: ProfileRecord = {
            id,
            email: dto.email,
            role: Role.INSTITUTION,
            name: dto.name,
            fiscalId: dto.fiscalId,
          };

          institutions.push(profile);
          accounts.push({
            accountId: `account-${accounts.length + 1}`,
            profileId: id,
            email: dto.email,
            password: dto.password,
            role: Role.INSTITUTION,
          });

          return profile;
        },
      ),
      findAll: jest.fn(async () => institutions),
      findOne: jest.fn(async (id: string) => {
        const institution = institutions.find((i) => i.id === id);
        if (!institution) {
          throw new Error('Institution not found');
        }
        return institution;
      }),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const jwtAuthGuardMock = {
      canActivate: (context: ExecutionContext) => {
        const req = context.switchToHttp().getRequest<{
          headers: { authorization?: string };
          user?: { role: Role; userId: string };
        }>();

        const authHeader = req.headers.authorization ?? '';

        if (authHeader === 'Bearer admin-token') {
          req.user = { role: Role.ADMIN, userId: 'admin-1' };
          return true;
        }

        if (authHeader === 'Bearer donor-token') {
          req.user = { role: Role.DONOR, userId: 'donor-1' };
          return true;
        }

        if (authHeader === 'Bearer institution-token') {
          req.user = { role: Role.INSTITUTION, userId: 'institution-1' };
          return true;
        }

        return false;
      },
    };

    const reflector = new Reflector();
    const rolesGuardMock = {
      canActivate: (context: ExecutionContext) => {
        const requiredRoles =
          reflector.getAllAndOverride<Role[]>('roles', [
            context.getHandler(),
            context.getClass(),
          ]) ?? [];

        if (!requiredRoles.length) {
          return true;
        }

        const req = context.switchToHttp().getRequest<{ user?: { role?: Role } }>();
        return requiredRoles.includes(req.user?.role as Role);
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [
        AuthController,
        AdminsController,
        DonorsController,
        InstitutionsController,
      ],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: AdminsService, useValue: mockAdminsService },
        { provide: DonorsService, useValue: mockDonorsService },
        { provide: InstitutionsService, useValue: mockInstitutionsService },
        {
          provide: BlockchainScannerService,
          useValue: {
            getBalance: jest.fn(),
            getNativeBalance: jest.fn(),
            getNativeSymbol: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(jwtAuthGuardMock)
      .overrideGuard(RolesGuard)
      .useValue(rolesGuardMock)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('should register and login donor, admin, and institution', async () => {
    const adminLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'bootstrap@healcoin.com', password: 'Admin123!' })
      .expect(200);

    expect(adminLoginResponse.body.access_token).toBe('admin-token');

    const donorEmail = 'donor@healcoin.com';
    const donorPassword = 'Donor123!';

    await request(app.getHttpServer())
      .post('/donors')
      .send({
        email: donorEmail,
        password: donorPassword,
        firstName: 'Ana',
        lastName: 'Silva',
        fiscalId: '123456789',
        address: 'Rua A',
        country: 'Portugal',
      })
      .expect(201);

    const donorLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: donorEmail, password: donorPassword })
      .expect(200);

    expect(donorLoginResponse.body.access_token).toBe('donor-token');

    const newAdminEmail = 'admin2@healcoin.com';
    const newAdminPassword = 'Admin234!';

    await request(app.getHttpServer())
      .post('/admins')
      .set('Authorization', 'Bearer admin-token')
      .send({
        email: newAdminEmail,
        password: newAdminPassword,
        name: 'Admin 2',
      })
      .expect(201);

    const newAdminLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: newAdminEmail, password: newAdminPassword })
      .expect(200);

    expect(newAdminLoginResponse.body.access_token).toBe('admin-token');

    const institutionEmail = 'institution@healcoin.com';
    const institutionPassword = 'Inst1234!';

    await request(app.getHttpServer())
      .post('/institutions')
      .set('Authorization', 'Bearer admin-token')
      .send({
        email: institutionEmail,
        password: institutionPassword,
        name: 'Hospital Central',
        fiscalId: '987654321',
        country: 'Portugal',
        address: 'Avenida B',
      })
      .expect(201);

    const institutionLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: institutionEmail, password: institutionPassword })
      .expect(200);

    expect(institutionLoginResponse.body.access_token).toBe('institution-token');
  });

  it('should block admin and institution creation without admin token', async () => {
    await request(app.getHttpServer())
      .post('/admins')
      .send({
        email: 'blocked-admin@healcoin.com',
        password: 'Blocked123!',
        name: 'Blocked Admin',
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/admins')
      .set('Authorization', 'Bearer donor-token')
      .send({
        email: 'blocked-admin-2@healcoin.com',
        password: 'Blocked123!',
        name: 'Blocked Admin 2',
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/institutions')
      .send({
        email: 'blocked-institution@healcoin.com',
        password: 'Blocked123!',
        name: 'Blocked Institution',
        fiscalId: '111111111',
        country: 'Portugal',
        address: 'Rua Sem Permissao',
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/institutions')
      .set('Authorization', 'Bearer donor-token')
      .send({
        email: 'blocked-institution-2@healcoin.com',
        password: 'Blocked123!',
        name: 'Blocked Institution 2',
        fiscalId: '222222222',
        country: 'Portugal',
        address: 'Rua Sem Permissao 2',
      })
      .expect(403);
  });

  it('should return 401 for wrong password on admin, donor, and institution', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'bootstrap@healcoin.com', password: 'wrong-password' })
      .expect(401);

    const donorEmail = 'wrongpass-donor@healcoin.com';
    const donorPassword = 'Donor123!';

    await request(app.getHttpServer())
      .post('/donors')
      .send({
        email: donorEmail,
        password: donorPassword,
        firstName: 'Rita',
        lastName: 'Costa',
        fiscalId: '333333333',
        address: 'Rua C',
        country: 'Portugal',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: donorEmail, password: 'wrong-password' })
      .expect(401);

    const institutionEmail = 'wrongpass-institution@healcoin.com';
    const institutionPassword = 'Inst1234!';

    await request(app.getHttpServer())
      .post('/institutions')
      .set('Authorization', 'Bearer admin-token')
      .send({
        email: institutionEmail,
        password: institutionPassword,
        name: 'Hospital Wrong Pass',
        fiscalId: '444444444',
        country: 'Portugal',
        address: 'Avenida C',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: institutionEmail, password: 'wrong-password' })
      .expect(401);
  });
});
