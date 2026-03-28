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
import { CampaignReviewDecision } from '../src/campaigns/enums/campaign-review-decision.enum';
import { Role } from '../src/auth/roles.enum';

describe('Campaigns Hybrid Endpoints (e2e)', () => {
  let app: INestApplication<App>;

  type SubmitCampaignDocumentsResult = Awaited<
    ReturnType<CampaignsService['submitCampaignDocuments']>
  >;
  type MoveToEscrowAfterGoalResult = Awaited<
    ReturnType<CampaignsService['moveToEscrowAfterGoal']>
  >;
  type ReviewCampaignResult = Awaited<
    ReturnType<CampaignsService['reviewCampaign']>
  >;
  type GetCampaignAuditResult = Awaited<
    ReturnType<CampaignsService['getCampaignAudit']>
  >;

  const campaignsService = {
    submitCampaignDocuments: jest.fn<
      CampaignsService['submitCampaignDocuments']
    >(),
    moveToEscrowAfterGoal: jest.fn<CampaignsService['moveToEscrowAfterGoal']>(),
    reviewCampaign: jest.fn<CampaignsService['reviewCampaign']>(),
    getCampaignAudit: jest.fn<CampaignsService['getCampaignAudit']>(),
  };

  beforeEach(async () => {
    campaignsService.submitCampaignDocuments.mockReset();
    campaignsService.moveToEscrowAfterGoal.mockReset();
    campaignsService.reviewCampaign.mockReset();
    campaignsService.getCampaignAudit.mockReset();

    campaignsService.submitCampaignDocuments.mockResolvedValue(
      {
        id: 'campaign-1',
        status: CampaignStatus.CLINICAL_REVIEW,
      } as SubmitCampaignDocumentsResult,
    );

    campaignsService.moveToEscrowAfterGoal.mockResolvedValue(
      {
        id: 'campaign-1',
        status: CampaignStatus.DOCS_PENDING,
      } as MoveToEscrowAfterGoalResult,
    );

    campaignsService.reviewCampaign.mockResolvedValue(
      {
        id: 'campaign-1',
        status: CampaignStatus.APPROVED_FOR_RELEASE,
      } as ReviewCampaignResult,
    );

    campaignsService.getCampaignAudit.mockResolvedValue(
      {
        campaignId: 'campaign-1',
        status: CampaignStatus.CLINICAL_REVIEW,
        documents: [],
        reviews: [],
        onchainEvents: [],
      } as GetCampaignAuditResult,
    );

    const jwtAuthGuardMock = {
      canActivate: (context: any) => {
        const req = context.switchToHttp().getRequest();
        const authHeader = req.headers.authorization || '';

        if (authHeader === 'Bearer admin-token') {
          req.user = { userId: 'admin-1', role: Role.ADMIN };
          return true;
        }

        if (authHeader === 'Bearer institution-token') {
          req.user = { userId: 'institution-1', role: Role.INSTITUTION };
          return true;
        }

        if (authHeader === 'Bearer donor-token') {
          req.user = { userId: 'donor-1', role: Role.DONOR };
          return true;
        }

        return false;
      },
    };

    const rolesGuardMock = {
      canActivate: (context: any) => {
        const requiredRoles: Role[] =
          Reflect.getMetadata('roles', context.getHandler()) || [];

        if (!requiredRoles.length) {
          return true;
        }

        const req = context.switchToHttp().getRequest();
        return requiredRoles.includes(req.user?.role);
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

  describe('POST /campaigns/:id/docs', () => {
    const payload = {
      bundleHash: '0xdocsHash',
      storageProvider: 's3',
      storageRef: 's3://bucket/docs',
    };

    it('should block unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .post('/campaigns/campaign-1/docs')
        .send(payload)
        .expect(403);

      expect(campaignsService.submitCampaignDocuments).not.toHaveBeenCalled();
    });

    it('should block donor role', async () => {
      await request(app.getHttpServer())
        .post('/campaigns/campaign-1/docs')
        .set('Authorization', 'Bearer donor-token')
        .send(payload)
        .expect(403);

      expect(campaignsService.submitCampaignDocuments).not.toHaveBeenCalled();
    });

    it('should allow institution role', async () => {
      const response = await request(app.getHttpServer())
        .post('/campaigns/campaign-1/docs')
        .set('Authorization', 'Bearer institution-token')
        .send(payload)
        .expect(201);

      expect(campaignsService.submitCampaignDocuments).toHaveBeenCalledWith(
        'campaign-1',
        payload,
        'institution-1',
        Role.INSTITUTION,
      );
      expect(response.body).toEqual(
        expect.objectContaining({
          id: 'campaign-1',
          status: CampaignStatus.CLINICAL_REVIEW,
        }),
      );
    });

    it('should allow admin role', async () => {
      await request(app.getHttpServer())
        .post('/campaigns/campaign-1/docs')
        .set('Authorization', 'Bearer admin-token')
        .send(payload)
        .expect(201);

      expect(campaignsService.submitCampaignDocuments).toHaveBeenCalledWith(
        'campaign-1',
        payload,
        'admin-1',
        Role.ADMIN,
      );
    });
  });

  describe('POST /campaigns/:id/escrow', () => {
    it('should block institution role', async () => {
      await request(app.getHttpServer())
        .post('/campaigns/campaign-1/escrow')
        .set('Authorization', 'Bearer institution-token')
        .expect(403);

      expect(campaignsService.moveToEscrowAfterGoal).not.toHaveBeenCalled();
    });

    it('should allow admin role', async () => {
      const response = await request(app.getHttpServer())
        .post('/campaigns/campaign-1/escrow')
        .set('Authorization', 'Bearer admin-token')
        .expect(201);

      expect(campaignsService.moveToEscrowAfterGoal).toHaveBeenCalledWith(
        'campaign-1',
      );
      expect(response.body).toEqual(
        expect.objectContaining({
          id: 'campaign-1',
          status: CampaignStatus.DOCS_PENDING,
        }),
      );
    });
  });

  describe('POST /campaigns/:id/review', () => {
    const payload = {
      decision: CampaignReviewDecision.APPROVED,
      reason: 'Clinical validation passed',
      decisionHash: '0xdecisionHash',
    };

    it('should block institution role', async () => {
      await request(app.getHttpServer())
        .post('/campaigns/campaign-1/review')
        .set('Authorization', 'Bearer institution-token')
        .send(payload)
        .expect(403);

      expect(campaignsService.reviewCampaign).not.toHaveBeenCalled();
    });

    it('should allow admin role', async () => {
      const response = await request(app.getHttpServer())
        .post('/campaigns/campaign-1/review')
        .set('Authorization', 'Bearer admin-token')
        .send(payload)
        .expect(201);

      expect(campaignsService.reviewCampaign).toHaveBeenCalledWith(
        'campaign-1',
        payload,
        'admin-1',
      );
      expect(response.body).toEqual(
        expect.objectContaining({
          id: 'campaign-1',
          status: CampaignStatus.APPROVED_FOR_RELEASE,
        }),
      );
    });
  });

  describe('GET /campaigns/:id/audit', () => {
    it('should block donor role', async () => {
      await request(app.getHttpServer())
        .get('/campaigns/campaign-1/audit')
        .set('Authorization', 'Bearer donor-token')
        .expect(403);

      expect(campaignsService.getCampaignAudit).not.toHaveBeenCalled();
    });

    it('should allow institution role', async () => {
      const response = await request(app.getHttpServer())
        .get('/campaigns/campaign-1/audit')
        .set('Authorization', 'Bearer institution-token')
        .expect(200);

      expect(campaignsService.getCampaignAudit).toHaveBeenCalledWith(
        'campaign-1',
      );
      expect(response.body).toEqual(
        expect.objectContaining({
          campaignId: 'campaign-1',
          documents: [],
          reviews: [],
          onchainEvents: [],
        }),
      );
    });

    it('should allow admin role', async () => {
      await request(app.getHttpServer())
        .get('/campaigns/campaign-1/audit')
        .set('Authorization', 'Bearer admin-token')
        .expect(200);

      expect(campaignsService.getCampaignAudit).toHaveBeenCalledWith(
        'campaign-1',
      );
    });
  });
});
