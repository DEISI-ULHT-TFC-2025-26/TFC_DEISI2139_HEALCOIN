import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CampaignsService } from './campaigns.service';
import { Campaign } from './entities/campaign.entity';
import { Institution } from '../institutions/entities/institution.entity';
import { BlockchainService } from '../blockchain/blockchain.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { Donation } from '../donations/entities/donation.entity';
import { CampaignStatus } from './enums/campaign-status.enum';
import { ValidationType } from './enums/validation-type.enum';
import { ValidationStrategyFactory } from './strategies/validation-strategy.factory';
import { IValidationStrategy } from './strategies/interfaces/validation-strategy.interface';
import { LockService } from './lock.service';
import { CampaignDocument } from './entities/campaign-document.entity';
import { CampaignReview } from './entities/campaign-review.entity';
import { CampaignOnchainAudit } from './entities/campaign-onchain-audit.entity';
import { Role } from '../auth/roles.enum';
import { CampaignReviewDecision } from './enums/campaign-review-decision.enum';
import { CampaignModelType } from './enums/campaign-model-type.enum';

describe('CampaignsService', () => {
  let service: CampaignsService;
  let campaignRepository: jest.Mocked<Repository<Campaign>>;
  let institutionRepository: jest.Mocked<Repository<Institution>>;
  let donationRepository: jest.Mocked<Repository<Donation>>;
  let campaignDocumentRepository: jest.Mocked<Repository<CampaignDocument>>;
  let campaignReviewRepository: jest.Mocked<Repository<CampaignReview>>;
  let campaignOnchainAuditRepository: jest.Mocked<
    Repository<CampaignOnchainAudit>
  >;
  let blockchainService: jest.Mocked<BlockchainService>;
  let validationStrategyFactory: jest.Mocked<ValidationStrategyFactory>;
  let lockService: jest.Mocked<LockService>;

  const mockInstitution = {
    id: 'institution-uuid-123',
    name: 'Test Hospital',
    email: 'hospital@test.com',
    walletAddress: '0xInstitutionWallet123',
    fiscalId: '987654321',
  };

  const mockCampaign = {
    id: 'campaign-uuid-456',
    title: 'Diabetes Treatment PT-001',
    description: 'Help patient with diabetes treatment',
    targetAmount: 5000,
    contractAddress: '0xCampaignContract456',
    status: CampaignStatus.ACTIVE,
    validationType: ValidationType.MANUAL_ADMIN,
    validationMetadata: { requiredApprovals: 2 },
    releaseTxHash: null,
    refundTxHash: null,
    institution: mockInstitution,
  };

  beforeEach(async () => {
    const mockCampaignRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    const mockInstitutionRepository = {
      findOne: jest.fn(),
    };

    const mockBlockchainService = {
      createCampaignOnBlockchain: jest.fn(),
      releaseCampaignFunds: jest.fn(),
      cancelCampaignOnChain: jest.fn(),
    };

    const mockDonationRepository = {
      createQueryBuilder: jest.fn(),
    };

    const mockCampaignDocumentRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
    };

    const mockCampaignReviewRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
    };

    const mockCampaignOnchainAuditRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
    };

    const mockValidationStrategyFactory = {
      getStrategy: jest.fn(),
    };

    const mockLockService = {
      tryAcquireLock: jest.fn(),
      releaseLock: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignsService,
        {
          provide: getRepositoryToken(Campaign),
          useValue: mockCampaignRepository,
        },
        {
          provide: getRepositoryToken(Institution),
          useValue: mockInstitutionRepository,
        },
        {
          provide: getRepositoryToken(Donation),
          useValue: mockDonationRepository,
        },
        {
          provide: getRepositoryToken(CampaignDocument),
          useValue: mockCampaignDocumentRepository,
        },
        {
          provide: getRepositoryToken(CampaignReview),
          useValue: mockCampaignReviewRepository,
        },
        {
          provide: getRepositoryToken(CampaignOnchainAudit),
          useValue: mockCampaignOnchainAuditRepository,
        },
        {
          provide: BlockchainService,
          useValue: mockBlockchainService,
        },
        {
          provide: ValidationStrategyFactory,
          useValue: mockValidationStrategyFactory,
        },
        {
          provide: LockService,
          useValue: mockLockService,
        },
      ],
    }).compile();

    service = module.get<CampaignsService>(CampaignsService);
    campaignRepository = module.get(getRepositoryToken(Campaign));
    institutionRepository = module.get(getRepositoryToken(Institution));
    donationRepository = module.get(getRepositoryToken(Donation));
    campaignDocumentRepository = module.get(
      getRepositoryToken(CampaignDocument),
    );
    campaignReviewRepository = module.get(getRepositoryToken(CampaignReview));
    campaignOnchainAuditRepository = module.get(
      getRepositoryToken(CampaignOnchainAudit),
    );
    blockchainService = module.get(BlockchainService);
    validationStrategyFactory = module.get(ValidationStrategyFactory);
    lockService = module.get(LockService);

    lockService.tryAcquireLock.mockResolvedValue({} as any);
    lockService.releaseLock.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const institutionId = 'institution-uuid-123';
    const createCampaignDto: CreateCampaignDto = {
      title: 'Diabetes Treatment PT-001',
      description: 'Help patient with diabetes treatment',
      targetAmount: 5000,
      validationType: ValidationType.MANUAL_ADMIN,
      validationMetadata: { requiredApprovals: 2 },
    };

    it('should successfully create a campaign with blockchain contract', async () => {
      // Arrange
      campaignRepository.findOne.mockResolvedValue(null);
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockResolvedValue(
        '0xCampaignContract456',
      );
      campaignRepository.create.mockReturnValue(mockCampaign as any);
      campaignRepository.save.mockResolvedValue(mockCampaign as any);

      // Act
      const result = await service.create(createCampaignDto, institutionId);

      // Assert
      expect(campaignRepository.findOne).toHaveBeenCalledWith({
        where: {
          title: createCampaignDto.title,
          institution: { id: institutionId },
        },
      });
      expect(institutionRepository.findOne).toHaveBeenCalledWith({
        where: { id: institutionId },
      });
      expect(blockchainService.createCampaignOnBlockchain).toHaveBeenCalledWith(
        createCampaignDto.title,
        createCampaignDto.description,
        createCampaignDto.targetAmount,
      );
      expect(campaignRepository.create).toHaveBeenCalledWith({
        title: createCampaignDto.title,
        description: createCampaignDto.description,
        targetAmount: createCampaignDto.targetAmount,
        contractAddress: '0xCampaignContract456',
        category: undefined,
        status: CampaignStatus.ACTIVE,
        validationType: createCampaignDto.validationType,
        validationMetadata: createCampaignDto.validationMetadata,
        modelType: CampaignModelType.ALL_OR_NOTHING,
        minClinicalAmount: undefined,
        longDescription: undefined,
        photoUrl: undefined,
        externalLinks: undefined,
        expectedImpact: undefined,
        deadline: undefined,
        institution: mockInstitution,
      });
      expect(campaignRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockCampaign);
      expect(result.contractAddress).toBe('0xCampaignContract456');
    });

    it('should handle campaign creation without description', async () => {
      // Arrange
      const dtoWithoutDescription = {
        ...createCampaignDto,
        description: undefined,
      };
      campaignRepository.findOne.mockResolvedValue(null);
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockResolvedValue(
        '0xCampaignContract789',
      );
      campaignRepository.create.mockReturnValue(mockCampaign as any);
      campaignRepository.save.mockResolvedValue(mockCampaign as any);

      // Act
      await service.create(dtoWithoutDescription, institutionId);

      // Assert
      expect(blockchainService.createCampaignOnBlockchain).toHaveBeenCalledWith(
        dtoWithoutDescription.title,
        '', // Should pass empty string
        dtoWithoutDescription.targetAmount,
      );
    });

    it('should throw NotFoundException if institution does not exist', async () => {
      // Arrange
      campaignRepository.findOne.mockResolvedValue(null);
      institutionRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        'Institution not found',
      );
      expect(
        blockchainService.createCampaignOnBlockchain,
      ).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if institution has no wallet', async () => {
      // Arrange
      const institutionWithoutWallet = {
        ...mockInstitution,
        walletAddress: null,
      };
      campaignRepository.findOne.mockResolvedValue(null);
      institutionRepository.findOne.mockResolvedValue(
        institutionWithoutWallet as any,
      );

      // Act & Assert
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        'Institution has no wallet address',
      );
      expect(
        blockchainService.createCampaignOnBlockchain,
      ).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException if blockchain deployment fails', async () => {
      // Arrange
      campaignRepository.findOne.mockResolvedValue(null);
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockRejectedValue(
        new Error('Gas limit exceeded'),
      );

      // Act & Assert
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        'Blockchain deployment failed',
      );
      expect(campaignRepository.save).not.toHaveBeenCalled();
    });

    it('should propagate blockchain error message', async () => {
      // Arrange
      campaignRepository.findOne.mockResolvedValue(null);
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockRejectedValue(
        new Error('Insufficient funds'),
      );

      // Act & Assert
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        'Blockchain deployment failed: Insufficient funds',
      );
    });

    it('should throw ConflictException when campaign title already exists', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);

      // Act & Assert
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.create(createCampaignDto, institutionId)).rejects.toThrow(
        'Campaign title already exists for this institution',
      );

      expect(institutionRepository.findOne).toHaveBeenCalledWith({
        where: { id: institutionId },
      });
      expect(
        blockchainService.createCampaignOnBlockchain,
      ).not.toHaveBeenCalled();
      expect(campaignRepository.save).not.toHaveBeenCalled();
    });

    it('should trim campaign title before checking and creating', async () => {
      // Arrange
      const dtoWithSpaces = {
        ...createCampaignDto,
        title: '   Diabetes Treatment PT-001   ',
      };
      campaignRepository.findOne.mockResolvedValue(null);
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockResolvedValue(
        '0xCampaignContract456',
      );
      campaignRepository.create.mockReturnValue(mockCampaign as any);
      campaignRepository.save.mockResolvedValue(mockCampaign as any);

      // Act
      await service.create(dtoWithSpaces, institutionId);

      // Assert
      expect(campaignRepository.findOne).toHaveBeenCalledWith({
        where: {
          title: 'Diabetes Treatment PT-001',
          institution: { id: institutionId },
        },
      });
      expect(blockchainService.createCampaignOnBlockchain).toHaveBeenCalledWith(
        'Diabetes Treatment PT-001',
        dtoWithSpaces.description,
        dtoWithSpaces.targetAmount,
      );
      expect(campaignRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Diabetes Treatment PT-001',
        }),
      );
    });
  });

  describe('findAll', () => {
    const buildCampaignQueryBuilder = (campaigns: unknown[]) => ({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(campaigns),
    });

    const buildDonationQueryBuilder = (totals: unknown[]) => ({
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue(totals),
    });

    it('should return campaigns with fundraising metrics', async () => {
      const campaigns = [
        mockCampaign,
        {
          ...mockCampaign,
          id: 'campaign-uuid-789',
          title: 'Another Campaign',
        },
      ];

      campaignRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(buildCampaignQueryBuilder(campaigns) as any);
      donationRepository.createQueryBuilder.mockReturnValue(
        buildDonationQueryBuilder([
          { campaignId: 'campaign-uuid-456', raisedAmount: '125.5' },
          { campaignId: 'campaign-uuid-789', raisedAmount: '20' },
        ]) as any,
      );

      const result = await service.findAll();

      expect(result).toEqual([
        {
          ...campaigns[0],
          raisedAmount: 125.5,
          remainingAmount: 4874.5,
          exceededAmount: 0,
          progressPercent: 2.51,
        },
        {
          ...campaigns[1],
          raisedAmount: 20,
          remainingAmount: 4980,
          exceededAmount: 0,
          progressPercent: 0.4,
        },
      ]);
    });

    it('should return empty array when no campaigns exist', async () => {
      campaignRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(buildCampaignQueryBuilder([]) as any);

      const result = await service.findAll();

      expect(result).toEqual([]);
      expect(donationRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should return overfunded metrics when raisedAmount exceeds targetAmount', async () => {
      const campaigns = [
        {
          ...mockCampaign,
          targetAmount: 100,
        },
      ];

      campaignRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(buildCampaignQueryBuilder(campaigns) as any);
      donationRepository.createQueryBuilder.mockReturnValue(
        buildDonationQueryBuilder([
          { campaignId: 'campaign-uuid-456', raisedAmount: '135' },
        ]) as any,
      );

      const result = await service.findAll();

      expect((result[0] as any).raisedAmount).toBe(135);
      expect((result[0] as any).remainingAmount).toBe(0);
      expect((result[0] as any).exceededAmount).toBe(35);
      expect((result[0] as any).progressPercent).toBe(135);
    });
  });

  describe('evaluateSettlementEligibility', () => {
    it('should evaluate eligibility through selected strategy', async () => {
      const strategy: IValidationStrategy = {
        evaluateEligibility: jest.fn().mockReturnValue({
          isEligible: true,
          reason: 'Meta atingida',
          readyToExecute: true,
        }),
      };

      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValue(mockCampaign as any);
      donationRepository.createQueryBuilder.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({ raisedAmount: '5000' }),
      } as any);
      validationStrategyFactory.getStrategy.mockReturnValue(strategy);

      const result = await service.evaluateSettlementEligibility(
        mockCampaign.id,
      );

      expect(validationStrategyFactory.getStrategy).toHaveBeenCalledWith(
        mockCampaign.validationType,
      );
      expect(strategy.evaluateEligibility).toHaveBeenCalledWith(
        expect.objectContaining({
          id: mockCampaign.id,
          raisedAmount: 5000,
        }),
      );
      expect(result.readyToExecute).toBe(true);
    });

    it('should throw NotFoundException for an unknown campaign', async () => {
      campaignRepository.findOne = jest.fn().mockResolvedValue(null);

      await expect(
        service.evaluateSettlementEligibility('unknown-campaign-id'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('moveToEscrowAfterGoal', () => {
    it('should move campaign to docs pending when goal is reached', async () => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.ACTIVE,
        } as any)
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.DOCS_PENDING,
        } as any);
      campaignRepository.update.mockResolvedValue({ affected: 1 } as any);
      jest.spyOn(service, 'evaluateSettlementEligibility').mockResolvedValue({
        isEligible: true,
        reason: 'Meta atingida',
        readyToExecute: false,
      } as any);

      const result = await service.moveToEscrowAfterGoal(mockCampaign.id);

      expect(campaignRepository.update).toHaveBeenCalledWith(
        {
          id: mockCampaign.id,
          status: expect.anything(),
        },
        expect.objectContaining({
          status: CampaignStatus.DOCS_PENDING,
          goalReachedAt: expect.any(Date),
          docsDeadlineAt: expect.any(Date),
        }),
      );
      expect(result.status).toBe(CampaignStatus.DOCS_PENDING);
    });

    it('should throw when campaign is not eligible for escrow transition', async () => {
      campaignRepository.findOne = jest.fn().mockResolvedValue({
        ...mockCampaign,
        status: CampaignStatus.ACTIVE,
      } as any);
      jest.spyOn(service, 'evaluateSettlementEligibility').mockResolvedValue({
        isEligible: false,
        reason: 'Meta ainda nao atingida',
        readyToExecute: false,
      } as any);

      await expect(
        service.moveToEscrowAfterGoal(mockCampaign.id),
      ).rejects.toThrow(BadRequestException);

      expect(campaignRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('submitCampaignDocuments', () => {
    const docsDto = {
      bundleHash: '0xabc123',
      storageProvider: 's3',
      storageRef: 's3://bucket/campaign/abc',
    };

    it('should submit docs and move campaign to clinical review', async () => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.DOCS_PENDING,
          institution: { id: 'institution-uuid-123' },
        } as any)
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.CLINICAL_REVIEW,
        } as any);

      campaignDocumentRepository.create.mockReturnValue({} as any);
      campaignDocumentRepository.save.mockResolvedValue({} as any);
      campaignOnchainAuditRepository.create.mockReturnValue({} as any);
      campaignOnchainAuditRepository.save.mockResolvedValue({} as any);
      campaignRepository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.submitCampaignDocuments(
        mockCampaign.id,
        docsDto,
        'institution-uuid-123',
        Role.INSTITUTION,
      );

      expect(campaignDocumentRepository.save).toHaveBeenCalled();
      expect(campaignOnchainAuditRepository.save).toHaveBeenCalled();
      expect(campaignRepository.update).toHaveBeenCalledWith(
        {
          id: mockCampaign.id,
          status: expect.anything(),
        },
        expect.objectContaining({
          status: CampaignStatus.CLINICAL_REVIEW,
          reviewStartedAt: expect.any(Date),
        }),
      );
      expect(result.status).toBe(CampaignStatus.CLINICAL_REVIEW);
    });

    it('should block institution from submitting docs to a campaign it does not own', async () => {
      campaignRepository.findOne = jest.fn().mockResolvedValue({
        ...mockCampaign,
        status: CampaignStatus.DOCS_PENDING,
        institution: { id: 'institution-owner' },
      } as any);

      await expect(
        service.submitCampaignDocuments(
          mockCampaign.id,
          docsDto,
          'institution-other',
          Role.INSTITUTION,
        ),
      ).rejects.toThrow(ConflictException);

      expect(campaignDocumentRepository.save).not.toHaveBeenCalled();
      expect(campaignRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('reviewCampaign', () => {
    it('should approve campaign and move to approved for release', async () => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.CLINICAL_REVIEW,
        } as any)
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.APPROVED_FOR_RELEASE,
        } as any);

      campaignReviewRepository.create.mockReturnValue({} as any);
      campaignReviewRepository.save.mockResolvedValue({} as any);
      campaignOnchainAuditRepository.create.mockReturnValue({} as any);
      campaignOnchainAuditRepository.save.mockResolvedValue({} as any);
      campaignRepository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.reviewCampaign(
        mockCampaign.id,
        {
          decision: CampaignReviewDecision.APPROVED,
          reason: 'Clinically valid',
          decisionHash: '0xdecisionHash',
        },
        'admin-uuid-1',
      );

      expect(campaignRepository.update).toHaveBeenCalledWith(
        { id: mockCampaign.id, status: CampaignStatus.CLINICAL_REVIEW },
        expect.objectContaining({
          status: CampaignStatus.APPROVED_FOR_RELEASE,
          reviewDecidedAt: expect.any(Date),
          approvedForReleaseAt: expect.any(Date),
        }),
      );
      expect(result.status).toBe(CampaignStatus.APPROVED_FOR_RELEASE);
    });

    it('should reject campaign and move to cancelled with refund window', async () => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.CLINICAL_REVIEW,
        } as any)
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.CANCELLED,
        } as any);

      campaignReviewRepository.create.mockReturnValue({} as any);
      campaignReviewRepository.save.mockResolvedValue({} as any);
      campaignOnchainAuditRepository.create.mockReturnValue({} as any);
      campaignOnchainAuditRepository.save.mockResolvedValue({} as any);
      campaignRepository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.reviewCampaign(
        mockCampaign.id,
        {
          decision: CampaignReviewDecision.REJECTED,
          reason: 'Missing critical docs',
          decisionHash: '0xdecisionHash2',
        },
        'admin-uuid-2',
      );

      expect(campaignRepository.update).toHaveBeenCalledWith(
        { id: mockCampaign.id, status: CampaignStatus.CLINICAL_REVIEW },
        expect.objectContaining({
          status: CampaignStatus.CANCELLED,
          cancellationReasonCode: 'CLINICAL_REJECTED',
          refundWindowOpensAt: expect.any(Date),
          refundWindowClosesAt: expect.any(Date),
        }),
      );
      expect(result.status).toBe(CampaignStatus.CANCELLED);
    });
  });

  describe('getCampaignAudit', () => {
    it('should return audit payload with docs, reviews and on-chain events', async () => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValue(mockCampaign as any);
      campaignDocumentRepository.find.mockResolvedValue([
        { id: 'doc-1' },
      ] as any);
      campaignReviewRepository.find.mockResolvedValue([
        { id: 'review-1' },
      ] as any);
      campaignOnchainAuditRepository.find.mockResolvedValue([
        { id: 'event-1' },
      ] as any);

      const result = await service.getCampaignAudit(mockCampaign.id);

      expect(result).toEqual({
        campaignId: mockCampaign.id,
        status: mockCampaign.status,
        documents: [{ id: 'doc-1' }],
        reviews: [{ id: 'review-1' }],
        onchainEvents: [{ id: 'event-1' }],
      });
    });
  });

  describe('executeSettlement', () => {
    it('should throw when campaign is not eligible to execute settlement', async () => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValue(mockCampaign as any);
      jest.spyOn(service, 'evaluateSettlementEligibility').mockResolvedValue({
        isEligible: true,
        reason: 'Aguarda validacao administrativa',
        readyToExecute: false,
      } as any);

      await expect(service.executeSettlement(mockCampaign.id)).rejects.toThrow(
        BadRequestException,
      );

      expect(blockchainService.releaseCampaignFunds).not.toHaveBeenCalled();
      expect(campaignRepository.update).not.toHaveBeenCalled();
      expect(lockService.releaseLock).toHaveBeenCalledWith(
        expect.anything(),
        mockCampaign.id,
      );
    });

    it('should throw when campaign lock cannot be acquired', async () => {
      lockService.tryAcquireLock.mockResolvedValue(null);

      await expect(service.executeSettlement(mockCampaign.id)).rejects.toThrow(
        ConflictException,
      );

      expect(blockchainService.releaseCampaignFunds).not.toHaveBeenCalled();
      expect(campaignRepository.update).not.toHaveBeenCalled();
      expect(lockService.releaseLock).not.toHaveBeenCalled();
    });

    it('should execute settlement and mark campaign as completed', async () => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValueOnce(mockCampaign as any)
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.COMPLETED,
          releaseTxHash: '0xrelease123',
        } as any);

      jest.spyOn(service, 'evaluateSettlementEligibility').mockResolvedValue({
        isEligible: true,
        reason: 'Ready',
        readyToExecute: true,
      } as any);

      campaignRepository.update
        .mockResolvedValueOnce({ affected: 1 } as any)
        .mockResolvedValueOnce({ affected: 1 } as any);

      blockchainService.releaseCampaignFunds.mockResolvedValue('0xrelease123');

      const result = await service.executeSettlement(mockCampaign.id);

      expect(blockchainService.releaseCampaignFunds).toHaveBeenCalledWith(
        mockCampaign.contractAddress,
      );
      expect(campaignRepository.update).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ id: mockCampaign.id }),
        { status: CampaignStatus.PROCESSING_RELEASE },
      );
      expect(campaignRepository.update).toHaveBeenNthCalledWith(
        2,
        {
          id: mockCampaign.id,
          status: CampaignStatus.PROCESSING_RELEASE,
        },
        {
          status: CampaignStatus.COMPLETED,
          releaseTxHash: '0xrelease123',
        },
      );
      expect(result.status).toBe(CampaignStatus.COMPLETED);
      expect(result.releaseTxHash).toBe('0xrelease123');
      expect(lockService.releaseLock).toHaveBeenCalledWith(
        expect.anything(),
        mockCampaign.id,
      );
    });
  });

  describe('cancelCampaign', () => {
    it('should throw NotFoundException when campaign does not exist', async () => {
      campaignRepository.findOne = jest.fn().mockResolvedValue(null);

      await expect(
        service.cancelCampaign('unknown-campaign-id'),
      ).rejects.toThrow(NotFoundException);

      expect(blockchainService.cancelCampaignOnChain).not.toHaveBeenCalled();
      expect(campaignRepository.update).not.toHaveBeenCalled();
      expect(lockService.releaseLock).toHaveBeenCalledWith(
        expect.anything(),
        'unknown-campaign-id',
      );
    });

    it('should throw when campaign cancellation lock cannot be acquired', async () => {
      lockService.tryAcquireLock.mockResolvedValue(null);

      await expect(service.cancelCampaign(mockCampaign.id)).rejects.toThrow(
        ConflictException,
      );

      expect(blockchainService.cancelCampaignOnChain).not.toHaveBeenCalled();
      expect(campaignRepository.update).not.toHaveBeenCalled();
      expect(lockService.releaseLock).not.toHaveBeenCalled();
    });

    it.each([
      CampaignStatus.PROCESSING_RELEASE,
      CampaignStatus.COMPLETED,
      CampaignStatus.CANCELLED,
    ])('should throw BadRequestException when status is %s', async (status) => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValue({ ...mockCampaign, status } as any);

      await expect(service.cancelCampaign(mockCampaign.id)).rejects.toThrow(
        BadRequestException,
      );

      expect(blockchainService.cancelCampaignOnChain).not.toHaveBeenCalled();
      expect(campaignRepository.update).not.toHaveBeenCalled();
      expect(lockService.releaseLock).toHaveBeenCalledWith(
        expect.anything(),
        mockCampaign.id,
      );
    });

    it('should cancel eligible campaign and persist refund transaction hash', async () => {
      campaignRepository.findOne = jest
        .fn()
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.ACTIVE,
        } as any)
        .mockResolvedValueOnce({
          ...mockCampaign,
          status: CampaignStatus.CANCELLED,
          refundTxHash: '0xcancel123',
        } as any);

      blockchainService.cancelCampaignOnChain.mockResolvedValue('0xcancel123');
      campaignRepository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.cancelCampaign(mockCampaign.id);

      expect(blockchainService.cancelCampaignOnChain).toHaveBeenCalledWith(
        mockCampaign.contractAddress,
      );
      expect(campaignRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: mockCampaign.id }),
        expect.objectContaining({
          status: CampaignStatus.CANCELLED,
          refundTxHash: '0xcancel123',
        }),
      );
      expect(result.status).toBe(CampaignStatus.CANCELLED);
      expect(result.refundTxHash).toBe('0xcancel123');
      expect(lockService.releaseLock).toHaveBeenCalledWith(
        expect.anything(),
        mockCampaign.id,
      );
    });

    it('should throw when cancellation update cannot be persisted', async () => {
      campaignRepository.findOne = jest.fn().mockResolvedValue({
        ...mockCampaign,
        status: CampaignStatus.ACTIVE,
      } as any);

      blockchainService.cancelCampaignOnChain.mockResolvedValue('0xcancel123');
      campaignRepository.update.mockResolvedValue({ affected: 0 } as any);

      await expect(service.cancelCampaign(mockCampaign.id)).rejects.toThrow(
        BadRequestException,
      );

      expect(lockService.releaseLock).toHaveBeenCalledWith(
        expect.anything(),
        mockCampaign.id,
      );
    });
  });
});
