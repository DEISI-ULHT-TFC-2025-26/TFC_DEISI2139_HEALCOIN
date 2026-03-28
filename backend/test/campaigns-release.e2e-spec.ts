import { INestApplication } from '@nestjs/common';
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
import { CampaignsController } from '../src/campaigns/campaigns.controller';
import { CampaignsService } from '../src/campaigns/campaigns.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { RolesGuard } from '../src/auth/roles.guard';
import { CampaignStatus } from '../src/campaigns/enums/campaign-status.enum';

describe('Campaigns Release Endpoint (e2e)', () => {
  let app: INestApplication<App>;
  let executeSettlementMock: jest.MockedFunction<
    (campaignId: string) => Promise<any>
  >;
  let cancelCampaignMock: jest.MockedFunction<
    (campaignId: string) => Promise<any>
  >;
  let campaignsService: {
    executeSettlement: (campaignId: string) => Promise<any>;
    cancelCampaign: (campaignId: string) => Promise<any>;
  };

  beforeEach(async () => {
    executeSettlementMock = jest
      .fn<(campaignId: string) => Promise<any>>()
      .mockResolvedValue({
        id: 'campaign-1',
        status: CampaignStatus.COMPLETED,
        releaseTxHash: '0xrelease123',
      });

    cancelCampaignMock = jest
      .fn<(campaignId: string) => Promise<any>>()
      .mockResolvedValue({
        id: 'campaign-1',
        status: CampaignStatus.CANCELLED,
        refundTxHash: '0xcancel123',
      });

    campaignsService = {
      executeSettlement: executeSettlementMock,
      cancelCampaign: cancelCampaignMock,
    };

    const jwtAuthGuardMock = {
      canActivate: (context: any) => {
        const request = context.switchToHttp().getRequest();
        const authHeader = request.headers.authorization || '';

        if (authHeader === 'Bearer admin-token') {
          request.user = { role: 'admin' };
          return true;
        }

        if (authHeader === 'Bearer donor-token') {
          request.user = { role: 'donor' };
          return true;
        }

        return false;
      },
    };

    const rolesGuardMock = {
      canActivate: (context: any) => {
        const request = context.switchToHttp().getRequest();
        return request.user?.role === 'admin';
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [CampaignsController],
      providers: [
        {
          provide: CampaignsService,
          useValue: campaignsService,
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

  it('POST /campaigns/:id/release should block unauthenticated access', async () => {
    await request(app.getHttpServer())
      .post('/campaigns/campaign-1/release')
      .expect(403);

    expect(executeSettlementMock).not.toHaveBeenCalled();
  });

  it('POST /campaigns/:id/release should block non-admin users', async () => {
    await request(app.getHttpServer())
      .post('/campaigns/campaign-1/release')
      .set('Authorization', 'Bearer donor-token')
      .expect(403);

    expect(executeSettlementMock).not.toHaveBeenCalled();
  });

  it('POST /campaigns/:id/release should allow admin and execute settlement', async () => {
    const response = await request(app.getHttpServer())
      .post('/campaigns/campaign-1/release')
      .set('Authorization', 'Bearer admin-token')
      .expect(201);

    expect(executeSettlementMock).toHaveBeenCalledWith('campaign-1');
    expect(response.body).toEqual(
      expect.objectContaining({
        id: 'campaign-1',
        status: CampaignStatus.COMPLETED,
        releaseTxHash: '0xrelease123',
      }),
    );
  });

  it('POST /campaigns/:id/cancel should block unauthenticated access', async () => {
    await request(app.getHttpServer())
      .post('/campaigns/campaign-1/cancel')
      .expect(403);

    expect(cancelCampaignMock).not.toHaveBeenCalled();
  });

  it('POST /campaigns/:id/cancel should block non-admin users', async () => {
    await request(app.getHttpServer())
      .post('/campaigns/campaign-1/cancel')
      .set('Authorization', 'Bearer donor-token')
      .expect(403);

    expect(cancelCampaignMock).not.toHaveBeenCalled();
  });

  it('POST /campaigns/:id/cancel should allow admin and execute cancellation', async () => {
    const response = await request(app.getHttpServer())
      .post('/campaigns/campaign-1/cancel')
      .set('Authorization', 'Bearer admin-token')
      .expect(201);

    expect(cancelCampaignMock).toHaveBeenCalledWith('campaign-1');
    expect(response.body).toEqual(
      expect.objectContaining({
        id: 'campaign-1',
        status: CampaignStatus.CANCELLED,
        refundTxHash: '0xcancel123',
      }),
    );
  });
});
