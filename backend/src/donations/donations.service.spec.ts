import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DonationsService } from './donations.service';
import { Donation } from './entities/donation.entity';
import { Donor } from '../donors/entities/donor.entity';
import { Campaign } from '../campaigns/entities/campaign.entity';
import { CreateDonationDto } from './dto/create-donation.dto';
import { NotFoundException } from '@nestjs/common';

describe('DonationsService', () => {
  let service: DonationsService;
  let donationRepository: jest.Mocked<Repository<Donation>>;
  let donorRepository: jest.Mocked<Repository<Donor>>;
  let campaignRepository: jest.Mocked<Repository<Campaign>>;

  const mockDonor = {
    id: 'donor-uuid',
    fiscalId: '123456789',
    email: 'donor@test.com',
    firstName: 'John',
    lastName: 'Doe',
  };

  const mockCampaign = {
    id: 'campaign-uuid',
    title: 'Test Campaign',
    goalFiat: 1000,
    contractAddress: '0xABC123',
  };

  const mockDonation = {
    id: 'donation-uuid',
    amountFiat: 50.0,
    amountToken: 500.0,
    currency: 'EUR',
    donorNif: '123456789',
    txHash: '0xmockhash123',
    status: 'CONFIRMED',
    donationDate: new Date(),
    donor: mockDonor,
    campaign: mockCampaign,
  };

  beforeEach(async () => {
    const mockDonationRepository = {
      create: jest.fn(),
      save: jest.fn(),
    };

    const mockDonorRepository = {
      findOne: jest.fn(),
    };

    const mockCampaignRepository = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonationsService,
        {
          provide: getRepositoryToken(Donation),
          useValue: mockDonationRepository,
        },
        {
          provide: getRepositoryToken(Donor),
          useValue: mockDonorRepository,
        },
        {
          provide: getRepositoryToken(Campaign),
          useValue: mockCampaignRepository,
        },
      ],
    }).compile();

    service = module.get<DonationsService>(DonationsService);
    donationRepository = module.get(getRepositoryToken(Donation));
    donorRepository = module.get(getRepositoryToken(Donor));
    campaignRepository = module.get(getRepositoryToken(Campaign));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDonationDto: CreateDonationDto = {
      donorNif: '123456789',
      campaignId: 'campaign-uuid',
      amountFiat: 50.0,
    };

    it('should create a mock donation successfully', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);
      donationRepository.create.mockReturnValue(mockDonation as any);
      donationRepository.save.mockResolvedValue(mockDonation as any);

      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      // Act
      const result = await service.create(createDonationDto);

      // Assert
      expect(donorRepository.findOne).toHaveBeenCalledWith({
        where: { fiscalId: createDonationDto.donorNif },
      });
      expect(campaignRepository.findOne).toHaveBeenCalledWith({
        where: { id: createDonationDto.campaignId },
      });
      expect(donationRepository.create).toHaveBeenCalled();
      expect(donationRepository.save).toHaveBeenCalled();
      expect(result).toBeDefined();
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[TESTING] Created MOCK donation'),
      );

      consoleLogSpy.mockRestore();
    });

    it('should throw NotFoundException when donor not found', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.create(createDonationDto)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.create(createDonationDto)).rejects.toThrow(
        `Donor with NIF ${createDonationDto.donorNif} not found`,
      );
      expect(campaignRepository.findOne).not.toHaveBeenCalled();
      expect(donationRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when campaign not found', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.create(createDonationDto)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.create(createDonationDto)).rejects.toThrow(
        'Campaign not found with the provided ID',
      );
      expect(donationRepository.save).not.toHaveBeenCalled();
    });

    it('should generate fake transaction hash with 0x prefix', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);

      let capturedDonation: any;
      donationRepository.create.mockImplementation((dto) => {
        capturedDonation = dto;
        return dto as any;
      });
      donationRepository.save.mockResolvedValue(mockDonation as any);

      // Act
      await service.create(createDonationDto);

      // Assert
      expect(capturedDonation.txHash).toMatch(/^0x[a-f0-9]+$/);
    });

    it('should convert fiat amount to token amount (1:10 ratio)', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);

      let capturedDonation: any;
      donationRepository.create.mockImplementation((dto) => {
        capturedDonation = dto;
        return dto as any;
      });
      donationRepository.save.mockResolvedValue(mockDonation as any);

      // Act
      await service.create(createDonationDto);

      // Assert
      expect(capturedDonation.amountFiat).toBe(50.0);
      expect(capturedDonation.amountToken).toBe(500.0); // 50 * 10
    });

    it('should set status to CONFIRMED', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);

      let capturedDonation: any;
      donationRepository.create.mockImplementation((dto) => {
        capturedDonation = dto;
        return dto as any;
      });
      donationRepository.save.mockResolvedValue(mockDonation as any);

      // Act
      await service.create(createDonationDto);

      // Assert
      expect(capturedDonation.status).toBe('CONFIRMED');
    });

    it('should set currency to EUR', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);

      let capturedDonation: any;
      donationRepository.create.mockImplementation((dto) => {
        capturedDonation = dto;
        return dto as any;
      });
      donationRepository.save.mockResolvedValue(mockDonation as any);

      // Act
      await service.create(createDonationDto);

      // Assert
      expect(capturedDonation.currency).toBe('EUR');
    });

    it('should set donationDate to current timestamp', async () => {
      // Arrange
      const beforeDate = new Date();
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);

      let capturedDonation: any;
      donationRepository.create.mockImplementation((dto) => {
        capturedDonation = dto;
        return dto as any;
      });
      donationRepository.save.mockResolvedValue(mockDonation as any);

      // Act
      await service.create(createDonationDto);
      const afterDate = new Date();

      // Assert
      expect(capturedDonation.donationDate).toBeInstanceOf(Date);
      expect(capturedDonation.donationDate.getTime()).toBeGreaterThanOrEqual(
        beforeDate.getTime(),
      );
      expect(capturedDonation.donationDate.getTime()).toBeLessThanOrEqual(
        afterDate.getTime(),
      );
    });

    it('should create relations with donor and campaign entities', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);

      let capturedDonation: any;
      donationRepository.create.mockImplementation((dto) => {
        capturedDonation = dto;
        return dto as any;
      });
      donationRepository.save.mockResolvedValue(mockDonation as any);

      // Act
      await service.create(createDonationDto);

      // Assert
      expect(capturedDonation.donor).toEqual(mockDonor);
      expect(capturedDonation.campaign).toEqual(mockCampaign);
      expect(capturedDonation.donorNif).toBe(createDonationDto.donorNif);
    });

    it('should validate donor before campaign', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      campaignRepository.findOne.mockResolvedValue(mockCampaign as any);
      donationRepository.create.mockReturnValue(mockDonation as any);
      donationRepository.save.mockResolvedValue(mockDonation as any);

      // Act
      await service.create(createDonationDto);

      // Assert
      expect(donorRepository.findOne).toHaveBeenCalled();
      expect(campaignRepository.findOne).toHaveBeenCalled();
    });
  });
});
