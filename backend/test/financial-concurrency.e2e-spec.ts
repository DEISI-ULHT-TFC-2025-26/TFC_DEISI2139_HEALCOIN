import { ConflictException, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { RolesGuard } from '../src/auth/roles.guard';
import { DepositsController } from '../src/deposits/deposits.controller';
import { DepositsService } from '../src/deposits/deposits.service';
import { DonationsController } from '../src/donations/donations.controller';
import { DonationsService } from '../src/donations/donations.service';

describe('Financial Concurrency (e2e)', () => {
  let app: INestApplication<App>;

  const activeDonationUsers = new Set<string>();
  const activeMintUsers = new Set<string>();

  const donationDelayMs = 120;
  const mintDelayMs = 120;

  const depositTargetById = new Map<string, string>([
    ['dep-a1', 'donor-a'],
    ['dep-a2', 'donor-a'],
    ['dep-b1', 'donor-b'],
  ]);

  const donationsServiceMock = {
    create: jest.fn(async (donorId: string) => {
      if (activeDonationUsers.has(donorId)) {
        throw new ConflictException(
          'Ja existe uma transacao em curso para a sua carteira.',
        );
      }

      activeDonationUsers.add(donorId);

      try {
        await new Promise((resolve) => setTimeout(resolve, donationDelayMs));

        return {
          id: `donation-${donorId}`,
          status: 'CONFIRMED',
          txHash: `0xtx-${donorId}`,
        };
      } finally {
        activeDonationUsers.delete(donorId);
      }
    }),
  };

  const depositsServiceMock = {
    requestTopUp: jest.fn(),
    findAllPending: jest.fn(),
    approveTopUp: jest.fn(async (depositId: string) => {
      const targetUserId = depositTargetById.get(depositId);

      if (!targetUserId) {
        throw new Error(`Unknown deposit id ${depositId}`);
      }

      if (activeMintUsers.has(targetUserId)) {
        throw new ConflictException(
          'Ja existe uma transacao em curso para esta carteira.',
        );
      }

      activeMintUsers.add(targetUserId);

      try {
        await new Promise((resolve) => setTimeout(resolve, mintDelayMs));

        return {
          id: depositId,
          donorId: targetUserId,
          status: 'COMPLETED',
          transactionHash: `0xmint-${depositId}`,
        };
      } finally {
        activeMintUsers.delete(targetUserId);
      }
    }),
  };

  beforeEach(async () => {
    activeDonationUsers.clear();
    activeMintUsers.clear();
    donationsServiceMock.create.mockClear();
    depositsServiceMock.approveTopUp.mockClear();

    const jwtAuthGuardMock = {
      canActivate: (context: any) => {
        const req = context.switchToHttp().getRequest();
        const authHeader = req.headers.authorization || '';

        if (authHeader === 'Bearer donor-a-token') {
          req.user = { id: 'donor-a', userId: 'donor-a', role: 'donor' };
          return true;
        }

        if (authHeader === 'Bearer donor-b-token') {
          req.user = { id: 'donor-b', userId: 'donor-b', role: 'donor' };
          return true;
        }

        if (authHeader === 'Bearer admin-token') {
          req.user = { id: 'admin-1', userId: 'admin-1', role: 'admin' };
          return true;
        }

        return false;
      },
    };

    const rolesGuardMock = {
      canActivate: (context: any) => {
        const req = context.switchToHttp().getRequest();
        return req.user?.role === 'admin';
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [DonationsController, DepositsController],
      providers: [
        {
          provide: DonationsService,
          useValue: donationsServiceMock,
        },
        {
          provide: DepositsService,
          useValue: depositsServiceMock,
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

  it('POST /donations should return one success and one 409 for same donor in parallel', async () => {
    const payload = {
      campaignId: '11111111-1111-1111-1111-111111111111',
      amount: 10,
    };

    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post('/donations')
        .set('Authorization', 'Bearer donor-a-token')
        .send(payload),
      request(app.getHttpServer())
        .post('/donations')
        .set('Authorization', 'Bearer donor-a-token')
        .send(payload),
    ]);

    const statusCodes = [r1.status, r2.status].sort((a, b) => a - b);

    expect(statusCodes).toEqual([201, 409]);
    expect(donationsServiceMock.create).toHaveBeenCalledTimes(2);
  });

  it('POST /donations should allow parallel donations from different donors', async () => {
    const payload = {
      campaignId: '22222222-2222-2222-2222-222222222222',
      amount: 15,
    };

    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post('/donations')
        .set('Authorization', 'Bearer donor-a-token')
        .send(payload),
      request(app.getHttpServer())
        .post('/donations')
        .set('Authorization', 'Bearer donor-b-token')
        .send(payload),
    ]);

    expect([r1.status, r2.status]).toEqual([201, 201]);
  });

  it('POST /deposits/:id/approve should return one success and one 409 for same target donor in parallel', async () => {
    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post('/deposits/dep-a1/approve')
        .set('Authorization', 'Bearer admin-token'),
      request(app.getHttpServer())
        .post('/deposits/dep-a2/approve')
        .set('Authorization', 'Bearer admin-token'),
    ]);

    const statusCodes = [r1.status, r2.status].sort((a, b) => a - b);

    expect(statusCodes).toEqual([201, 409]);
    expect(depositsServiceMock.approveTopUp).toHaveBeenCalledTimes(2);
  });

  it('POST /deposits/:id/approve should allow parallel mint approvals for different target donors', async () => {
    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post('/deposits/dep-a1/approve')
        .set('Authorization', 'Bearer admin-token'),
      request(app.getHttpServer())
        .post('/deposits/dep-b1/approve')
        .set('Authorization', 'Bearer admin-token'),
    ]);

    expect([r1.status, r2.status]).toEqual([201, 201]);
  });
});
