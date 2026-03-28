import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FiscalService } from './fiscal.service';
import { FiscalReport } from './entities/fiscal-report.entity';
import { Donation } from '../donations/entities/donation.entity';
import { Donor } from '../donors/entities/donor.entity';
import { FiscalReportStatus } from './enums/fiscal-report-status.enum';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('FiscalService', () => {
  let service: FiscalService;
  let donationRepository: jest.Mocked<Repository<Donation>>;
  let reportRepository: jest.Mocked<Repository<FiscalReport>>;
  let donorRepository: jest.Mocked<Repository<Donor>>;
  let mockQueryBuilder: any;

  const mockDonor = {
    id: 'donor-uuid',
    fiscalId: '123456789',
    email: 'donor@test.com',
  };

  const mockDonations = [
    {
      id: 'donation-1',
      donorNif: '123456789',
      amountFiat: 50.0,
      currency: 'EUR',
      status: 'CONFIRMED',
      donationDate: new Date('2024-03-15'),
      txHash: '0xabc123',
      campaign: { id: 'campaign-1', title: 'Campaign A' },
    },
    {
      id: 'donation-2',
      donorNif: '123456789',
      amountFiat: 100.5,
      currency: 'EUR',
      status: 'CONFIRMED',
      donationDate: new Date('2024-06-20'),
      txHash: '0xdef456',
      campaign: { id: 'campaign-2', title: 'Campaign B' },
    },
  ];

  const mockReport = {
    id: 'report-1',
    donorNif: '123456789',
    year: 2024,
    totalDonated: 150.5,
    details: [
      {
        id: 'donation-1',
        date: new Date('2024-03-15'),
        amount: 50.0,
        currency: 'EUR',
        txHash: '0xabc123',
        campaignTitle: 'Campaign A',
      },
      {
        id: 'donation-2',
        date: new Date('2024-06-20'),
        amount: 100.5,
        currency: 'EUR',
        txHash: '0xdef456',
        campaignTitle: 'Campaign B',
      },
    ],
    status: FiscalReportStatus.CURRENT,
  };

  beforeEach(async () => {
    mockQueryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };

    const mockDonationRepository = {
      find: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    const mockReportRepository = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    const mockDonorRepository = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FiscalService,
        {
          provide: getRepositoryToken(Donation),
          useValue: mockDonationRepository,
        },
        {
          provide: getRepositoryToken(FiscalReport),
          useValue: mockReportRepository,
        },
        {
          provide: getRepositoryToken(Donor),
          useValue: mockDonorRepository,
        },
      ],
    }).compile();

    service = module.get<FiscalService>(FiscalService);
    donationRepository = module.get(getRepositoryToken(Donation));
    reportRepository = module.get(getRepositoryToken(FiscalReport));
    donorRepository = module.get(getRepositoryToken(Donor));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateReport', () => {
    it('should throw NotFoundException when donor not found', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.generateReport('non-existent-uuid', 2024),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.generateReport('non-existent-uuid', 2024),
      ).rejects.toThrow('No donor found with ID non-existent-uuid');
    });

    it('should throw BadRequestException when no confirmed donations found for year', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      // Act & Assert
      await expect(service.generateReport('donor-uuid', 2024)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.generateReport('donor-uuid', 2024)).rejects.toThrow(
        'No confirmed donations found for Donor in 2024.',
      );
    });

    it('should handle donations without campaign gracefully', async () => {
      // Arrange
      const donationsWithoutCampaign: any[] = [
        {
          id: 'donation-orphan',
          donorNif: '123456789',
          amountFiat: 30.0,
          currency: 'EUR',
          status: 'CONFIRMED',
          donationDate: new Date('2024-08-10'),
          txHash: '0xorphan',
          campaign: null, // No campaign
        },
      ];

      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      mockQueryBuilder.getMany.mockResolvedValue(donationsWithoutCampaign);
      reportRepository.findOne.mockResolvedValue(null);
      reportRepository.create.mockImplementation((dto: any) => dto);
      reportRepository.save.mockResolvedValue({} as any);

      // Act
      await service.generateReport('donor-uuid', 2024);

      // Assert
      expect(reportRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: [
            expect.objectContaining({
              campaignTitle: 'Unknown Campaign',
            }),
          ],
        }),
      );
    });

    it('should create new report and mark existing one as OBSOLETE when recreating', async () => {
      // Arrange
      const outdatedReport = {
        ...mockReport,
        totalDonated: 50.0,
      };

      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      mockQueryBuilder.getMany.mockResolvedValue(mockDonations);
      reportRepository.findOne.mockResolvedValue(outdatedReport as any);
      reportRepository.create.mockImplementation((dto: any) => dto);
      reportRepository.save.mockResolvedValue(mockReport as any);

      // Act
      await service.generateReport('donor-uuid', 2024);

      // Assert
      expect(outdatedReport.status).toBe(FiscalReportStatus.OBSOLETE);
      expect(reportRepository.save).toHaveBeenCalledWith(outdatedReport); // Marks as obsolete
      expect(reportRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          year: 2024,
          totalDonated: 150.5,
          status: FiscalReportStatus.CURRENT,
        }),
      );
      expect(reportRepository.save).toHaveBeenCalledTimes(2); // Obsolete + New Current
    });

    it('should construct correctly if no previous report exists', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      mockQueryBuilder.getMany.mockResolvedValue(mockDonations);
      reportRepository.findOne.mockResolvedValue(null); // No previous report
      reportRepository.create.mockImplementation((dto: any) => dto);
      reportRepository.save.mockResolvedValue(mockReport as any);

      // Act
      await service.generateReport('donor-uuid', 2024);

      // Assert
      expect(reportRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          donor: mockDonor,
          donorNif: '123456789',
          year: 2024,
          totalDonated: 150.5,
          status: FiscalReportStatus.CURRENT,
        }),
      );
      expect(reportRepository.save).toHaveBeenCalledTimes(1); // Only the new Current
    });
  });

  describe('findCurrent', () => {
    it('should return current report when it exists', async () => {
      // Arrange
      reportRepository.findOne.mockResolvedValue(mockReport as any);

      // Act
      const result = await service.findCurrent('donor-uuid', 2024);

      // Assert
      expect(reportRepository.findOne).toHaveBeenCalledWith({
        where: {
          donor: { id: 'donor-uuid' },
          year: 2024,
          status: FiscalReportStatus.CURRENT,
        },
      });
      expect(result).toEqual(mockReport);
    });

    it('should throw NotFoundException when no current report exists', async () => {
      // Arrange
      reportRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findCurrent('donor-uuid', 2024)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findCurrent('donor-uuid', 2024)).rejects.toThrow(
        'No report generated yet. Please generate one first.',
      );
    });
  });
});
