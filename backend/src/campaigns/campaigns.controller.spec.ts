import { Test, TestingModule } from '@nestjs/testing';
import { CampaignsController } from './campaigns.controller';
import { CampaignsService } from './campaigns.service';
import { Role } from '../auth/roles.enum';

describe('CampaignsController', () => {
  let controller: CampaignsController;
  let service: jest.Mocked<CampaignsService>;

  beforeEach(async () => {
    const mockCampaignsService = {
      create: jest.fn(),
      findAll: jest.fn(),
      submitCampaignDocuments: jest.fn(),
      moveToEscrowAfterGoal: jest.fn(),
      reviewCampaign: jest.fn(),
      getCampaignAudit: jest.fn(),
      executeSettlement: jest.fn(),
      cancelCampaign: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CampaignsController],
      providers: [
        {
          provide: CampaignsService,
          useValue: mockCampaignsService,
        },
      ],
    }).compile();

    controller = module.get<CampaignsController>(CampaignsController);
    service = module.get(CampaignsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should delegate campaign creation to service', async () => {
      const dto = {
        title: 'Campaign A',
        targetAmount: 100,
        validationType: 'AUTO_GOAL',
      } as any;
      const expected = { id: 'campaign-1' };
      service.create.mockResolvedValue(expected as any);

      const result = await controller.create({ user: { userId: 'institution-1' } } as any, dto);

      expect(service.create).toHaveBeenCalledWith(dto, 'institution-1');
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should parse query params and pass normalized options', async () => {
      const expected = [{ id: 'campaign-1' }];
      service.findAll.mockResolvedValue(expected as any);

      const result = await controller.findAll('25', 'heal', 'asc');

      expect(service.findAll).toHaveBeenCalledWith({
        limit: 25,
        search: 'heal',
        sort: 'ASC',
      });
      expect(result).toEqual(expected);
    });

    it('should apply defaults when query params are missing', async () => {
      service.findAll.mockResolvedValue([] as any);

      await controller.findAll(undefined, undefined, undefined);

      expect(service.findAll).toHaveBeenCalledWith({
        limit: 10,
        search: '',
        sort: 'DESC',
      });
    });
  });

  describe('submitDocs', () => {
    it('should forward id, payload, user id and role', async () => {
      const dto = {
        bundleHash: '0xdocs',
        storageProvider: 's3',
        storageRef: 's3://bucket/path',
      };
      const req = { user: { userId: 'institution-1', role: Role.INSTITUTION } };
      service.submitCampaignDocuments.mockResolvedValue({
        id: 'campaign-1',
      } as any);

      const result = await controller.submitDocs('campaign-1', dto, req);

      expect(service.submitCampaignDocuments).toHaveBeenCalledWith(
        'campaign-1',
        dto,
        'institution-1',
        Role.INSTITUTION,
      );
      expect(result).toEqual({ id: 'campaign-1' });
    });

    it('should pass null identity values when request user is missing', async () => {
      const dto = {
        bundleHash: '0xdocs',
        storageProvider: 's3',
        storageRef: 's3://bucket/path',
      };
      const req = {};
      service.submitCampaignDocuments.mockResolvedValue({
        id: 'campaign-1',
      } as any);

      await controller.submitDocs('campaign-1', dto, req as any);

      expect(service.submitCampaignDocuments).toHaveBeenCalledWith(
        'campaign-1',
        dto,
        null,
        null,
      );
    });
  });

  describe('moveToEscrow', () => {
    it('should call service moveToEscrowAfterGoal', async () => {
      service.moveToEscrowAfterGoal.mockResolvedValue({
        id: 'campaign-1',
      } as any);

      const result = await controller.moveToEscrow('campaign-1');

      expect(service.moveToEscrowAfterGoal).toHaveBeenCalledWith('campaign-1');
      expect(result).toEqual({ id: 'campaign-1' });
    });
  });

  describe('review', () => {
    it('should pass admin reviewer id to service', async () => {
      const dto = {
        decision: 'APPROVED',
        reason: 'ok',
      } as any;
      const req = { user: { userId: 'admin-1' } };
      service.reviewCampaign.mockResolvedValue({ id: 'campaign-1' } as any);

      const result = await controller.review('campaign-1', dto, req);

      expect(service.reviewCampaign).toHaveBeenCalledWith(
        'campaign-1',
        dto,
        'admin-1',
      );
      expect(result).toEqual({ id: 'campaign-1' });
    });

    it('should pass empty reviewer id when request user is missing', async () => {
      const dto = { decision: 'REJECTED' } as any;
      service.reviewCampaign.mockResolvedValue({ id: 'campaign-1' } as any);

      await controller.review('campaign-1', dto, {} as any);

      expect(service.reviewCampaign).toHaveBeenCalledWith(
        'campaign-1',
        dto,
        '',
      );
    });
  });

  describe('audit', () => {
    it('should call service getCampaignAudit', async () => {
      const expected = { campaignId: 'campaign-1', documents: [] };
      service.getCampaignAudit.mockResolvedValue(expected as any);

      const result = await controller.audit('campaign-1');

      expect(service.getCampaignAudit).toHaveBeenCalledWith('campaign-1');
      expect(result).toEqual(expected);
    });
  });

  describe('release', () => {
    it('should call service executeSettlement', async () => {
      service.executeSettlement.mockResolvedValue({ id: 'campaign-1' } as any);

      const result = await controller.release('campaign-1');

      expect(service.executeSettlement).toHaveBeenCalledWith('campaign-1');
      expect(result).toEqual({ id: 'campaign-1' });
    });
  });

  describe('cancel', () => {
    it('should call service cancelCampaign', async () => {
      service.cancelCampaign.mockResolvedValue({ id: 'campaign-1' } as any);

      const result = await controller.cancel('campaign-1');

      expect(service.cancelCampaign).toHaveBeenCalledWith('campaign-1');
      expect(result).toEqual({ id: 'campaign-1' });
    });
  });
});
