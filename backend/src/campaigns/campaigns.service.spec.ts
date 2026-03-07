import { Test, TestingModule } from '@nestjs/testing';
import {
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

describe('CampaignsService', () => {
  let service: CampaignsService;
  let campaignRepository: jest.Mocked<Repository<Campaign>>;
  let institutionRepository: jest.Mocked<Repository<Institution>>;
  let donationRepository: jest.Mocked<Repository<Donation>>;
  let blockchainService: jest.Mocked<BlockchainService>;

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
    };

    const mockInstitutionRepository = {
      findOne: jest.fn(),
    };

    const mockBlockchainService = {
      createCampaignOnBlockchain: jest.fn(),
    };

    const mockDonationRepository = {
      createQueryBuilder: jest.fn(),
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
          provide: BlockchainService,
          useValue: mockBlockchainService,
        },
      ],
    }).compile();

    service = module.get<CampaignsService>(CampaignsService);
    campaignRepository = module.get(getRepositoryToken(Campaign));
    institutionRepository = module.get(getRepositoryToken(Institution));
    donationRepository = module.get(getRepositoryToken(Donation));
    blockchainService = module.get(BlockchainService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createCampaignDto: CreateCampaignDto = {
      title: 'Diabetes Treatment PT-001',
      description: 'Help patient with diabetes treatment',
      targetAmount: 5000,
      institutionId: 'institution-uuid-123',
      validationType: ValidationType.MANUAL_ADMIN,
      validationMetadata: { requiredApprovals: 2 },
    };

    it('should successfully create a campaign with blockchain contract', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockResolvedValue(
        '0xCampaignContract456',
      );
      campaignRepository.create.mockReturnValue(mockCampaign as any);
      campaignRepository.save.mockResolvedValue(mockCampaign as any);

      // Act
      const result = await service.create(createCampaignDto);

      // Assert
      expect(institutionRepository.findOne).toHaveBeenCalledWith({
        where: { id: createCampaignDto.institutionId },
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
        status: CampaignStatus.ACTIVE,
        validationType: createCampaignDto.validationType,
        validationMetadata: createCampaignDto.validationMetadata,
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
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockResolvedValue(
        '0xCampaignContract789',
      );
      campaignRepository.create.mockReturnValue(mockCampaign as any);
      campaignRepository.save.mockResolvedValue(mockCampaign as any);

      // Act
      await service.create(dtoWithoutDescription);

      // Assert
      expect(blockchainService.createCampaignOnBlockchain).toHaveBeenCalledWith(
        dtoWithoutDescription.title,
        '', // Should pass empty string
        dtoWithoutDescription.targetAmount,
      );
    });

    it('should throw NotFoundException if institution does not exist', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.create(createCampaignDto)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.create(createCampaignDto)).rejects.toThrow(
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
      institutionRepository.findOne.mockResolvedValue(
        institutionWithoutWallet as any,
      );

      // Act & Assert
      await expect(service.create(createCampaignDto)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.create(createCampaignDto)).rejects.toThrow(
        'Institution has no wallet address',
      );
      expect(
        blockchainService.createCampaignOnBlockchain,
      ).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException if blockchain deployment fails', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockRejectedValue(
        new Error('Gas limit exceeded'),
      );

      // Act & Assert
      await expect(service.create(createCampaignDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.create(createCampaignDto)).rejects.toThrow(
        'Blockchain deployment failed',
      );
      expect(campaignRepository.save).not.toHaveBeenCalled();
    });

    it('should propagate blockchain error message', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      blockchainService.createCampaignOnBlockchain.mockRejectedValue(
        new Error('Insufficient funds'),
      );

      // Act & Assert
      await expect(service.create(createCampaignDto)).rejects.toThrow(
        'Blockchain deployment failed: Insufficient funds',
      );
    });
  });

  describe('findAll', () => {
    it('should return all campaigns with institution relations', async () => {
      // Arrange
      const campaigns = [
        mockCampaign,
        {
          ...mockCampaign,
          id: 'campaign-uuid-789',
          title: 'Another Campaign',
        },
      ];
      campaignRepository.find.mockResolvedValue(campaigns as any);

      const queryBuilderMock = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          { campaignId: 'campaign-uuid-456', raisedAmount: '125.5' },
          { campaignId: 'campaign-uuid-789', raisedAmount: '20' },
        ]),
      };
      donationRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock as any,
      );

      // Act
      const result = await service.findAll();

      // Assert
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
      expect(campaignRepository.find).toHaveBeenCalledWith({
        relations: ['institution'],
      });
      expect(donationRepository.createQueryBuilder).toHaveBeenCalledWith(
        'donation',
      );
    });

    it('should return empty array if no campaigns exist', async () => {
      // Arrange
      campaignRepository.find.mockResolvedValue([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual([]);
      expect(donationRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should include institution data in each campaign', async () => {
      // Arrange
      campaignRepository.find.mockResolvedValue([mockCampaign] as any);

      const queryBuilderMock = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest
          .fn()
          .mockResolvedValue([
            { campaignId: 'campaign-uuid-456', raisedAmount: '50' },
          ]),
      };
      donationRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock as any,
      );

      // Act
      const result = await service.findAll();

      // Assert
      expect(result[0].institution).toBeDefined();
      expect(result[0].institution.name).toBe('Test Hospital');
      expect((result[0] as any).raisedAmount).toBe(50);
      expect((result[0] as any).remainingAmount).toBe(4950);
      expect((result[0] as any).exceededAmount).toBe(0);
      expect((result[0] as any).progressPercent).toBe(1);
    });

    it('should return overfunded metrics when raisedAmount exceeds targetAmount', async () => {
      const campaigns = [
        {
          ...mockCampaign,
          targetAmount: 100,
        },
      ];
      campaignRepository.find.mockResolvedValue(campaigns as any);

      const queryBuilderMock = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest
          .fn()
          .mockResolvedValue([
            { campaignId: 'campaign-uuid-456', raisedAmount: '135' },
          ]),
      };
      donationRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock as any,
      );

      const result = await service.findAll();

      expect((result[0] as any).raisedAmount).toBe(135);
      expect((result[0] as any).remainingAmount).toBe(0);
      expect((result[0] as any).exceededAmount).toBe(35);
      expect((result[0] as any).progressPercent).toBe(135);
    });

    it('should return null progress metrics when targetAmount is not configured', async () => {
      const campaigns = [
        {
          ...mockCampaign,
          targetAmount: null,
        },
      ];
      campaignRepository.find.mockResolvedValue(campaigns as any);

      const queryBuilderMock = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest
          .fn()
          .mockResolvedValue([
            { campaignId: 'campaign-uuid-456', raisedAmount: '35' },
          ]),
      };
      donationRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock as any,
      );

      const result = await service.findAll();

      expect((result[0] as any).raisedAmount).toBe(35);
      expect((result[0] as any).remainingAmount).toBeNull();
      expect((result[0] as any).exceededAmount).toBe(0);
      expect((result[0] as any).progressPercent).toBeNull();
    });
  });
});
