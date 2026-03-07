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
    const mockDonationRepository = {
      find: jest.fn(),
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
      await expect(service.generateReport('999999999', 2024)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.generateReport('999999999', 2024)).rejects.toThrow(
        'No donor found with NIF 999999999',
      );
    });

    it('should throw BadRequestException when no confirmed donations found for year', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      donationRepository.find.mockResolvedValue([]);

      // Act & Assert
      await expect(service.generateReport('123456789', 2024)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.generateReport('123456789', 2024)).rejects.toThrow(
        'No confirmed donations found for NIF 123456789 in 2024',
      );
    });

    it('should filter donations by year correctly', async () => {
      // Arrange
      const mixedYearDonations = [
        ...mockDonations,
        {
          id: 'donation-3',
          donorNif: '123456789',
          amountFiat: 25.0,
          currency: 'EUR',
          status: 'CONFIRMED',
          donationDate: new Date('2023-12-31'), // Different year
          txHash: '0x2023hash',
          campaign: { id: 'campaign-3', title: 'Campaign C' },
        },
      ];

      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      donationRepository.find.mockResolvedValue(mixedYearDonations as any);
      reportRepository.findOne.mockResolvedValue(null); // No existing report
      reportRepository.create.mockImplementation((dto) => dto as any);
      reportRepository.save.mockResolvedValue(mockReport as any);

      // Act
      const result = await service.generateReport('123456789', 2024);

      // Assert
      expect(reportRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.arrayContaining([
            expect.objectContaining({ id: 'donation-1' }),
            expect.objectContaining({ id: 'donation-2' }),
          ]),
        }),
      );
      expect(result).toBeDefined();
    });

    it('should create new report with correct total and details', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      donationRepository.find.mockResolvedValue(mockDonations as any);
      reportRepository.findOne.mockResolvedValue(null); // No existing report
      reportRepository.create.mockImplementation((dto) => dto as any);
      reportRepository.save.mockResolvedValue(mockReport as any);

      // Act
      const result = await service.generateReport('123456789', 2024);

      // Assert
      expect(reportRepository.create).toHaveBeenCalledWith({
        donor: mockDonor,
        donorNif: '123456789',
        year: 2024,
        totalDonated: 150.5, // 50.0 + 100.5
        details: expect.arrayContaining([
          expect.objectContaining({
            id: 'donation-1',
            amount: 50.0,
            campaignTitle: 'Campaign A',
          }),
          expect.objectContaining({
            id: 'donation-2',
            amount: 100.5,
            campaignTitle: 'Campaign B',
          }),
        ]),
        status: FiscalReportStatus.CURRENT,
      });
      expect(reportRepository.save).toHaveBeenCalled();
    });

    it('should return existing report when data has not changed', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      donationRepository.find.mockResolvedValue(mockDonations as any);
      reportRepository.findOne.mockResolvedValue(mockReport as any); // Existing report

      // Spy on console.log to verify optimization message
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      // Act
      const result = await service.generateReport('123456789', 2024);

      // Assert
      expect(result).toEqual(mockReport);
      expect(reportRepository.save).not.toHaveBeenCalled(); // Should NOT save
      expect(reportRepository.create).not.toHaveBeenCalled(); // Should NOT create new
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('is up to date'),
      );

      consoleLogSpy.mockRestore();
    });

    it('should mark existing report as OBSOLETE and create new when data changed', async () => {
      // Arrange
      const outdatedReport = {
        ...mockReport,
        totalDonated: 50.0, // Old total, different from current 150.5
        details: [mockReport.details[0]], // Only 1 donation, but we have 2 now
      };

      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      donationRepository.find.mockResolvedValue(mockDonations as any);
      reportRepository.findOne.mockResolvedValue(outdatedReport as any);
      reportRepository.create.mockImplementation((dto) => dto as any);
      reportRepository.save.mockResolvedValue(mockReport as any);

      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      // Act
      const result = await service.generateReport('123456789', 2024);

      // Assert
      expect(outdatedReport.status).toBe(FiscalReportStatus.OBSOLETE);
      expect(reportRepository.save).toHaveBeenCalledWith(outdatedReport);
      expect(reportRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          totalDonated: 150.5,
          status: FiscalReportStatus.CURRENT,
        }),
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Data changed'),
      );

      consoleLogSpy.mockRestore();
    });

    it('should handle donations without campaign gracefully', async () => {
      // Arrange
      const donationsWithoutCampaign = [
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
      donationRepository.find.mockResolvedValue(
        donationsWithoutCampaign as any,
      );
      reportRepository.findOne.mockResolvedValue(null);
      reportRepository.create.mockImplementation((dto) => dto as any);
      reportRepository.save.mockResolvedValue({} as any);

      // Act
      await service.generateReport('123456789', 2024);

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

    it('should only include CONFIRMED donations', async () => {
      // Arrange
      const mixedStatusDonations = [
        ...mockDonations,
        {
          id: 'donation-pending',
          donorNif: '123456789',
          amountFiat: 200.0,
          currency: 'EUR',
          status: 'PENDING', // Not confirmed
          donationDate: new Date('2024-07-01'),
          txHash: null,
          campaign: { id: 'campaign-4', title: 'Campaign D' },
        },
      ];

      donorRepository.findOne.mockResolvedValue(mockDonor as any);
      donationRepository.find.mockResolvedValue(mockDonations as any); // Repository filters CONFIRMED
      reportRepository.findOne.mockResolvedValue(null);
      reportRepository.create.mockImplementation((dto) => dto as any);
      reportRepository.save.mockResolvedValue(mockReport as any);

      // Act
      await service.generateReport('123456789', 2024);

      // Assert
      expect(donationRepository.find).toHaveBeenCalledWith({
        where: {
          donorNif: '123456789',
          status: 'CONFIRMED',
        },
        relations: ['campaign'],
        order: { donationDate: 'ASC' },
      });
    });
  });

  describe('findCurrent', () => {
    it('should return current report when it exists', async () => {
      // Arrange
      reportRepository.findOne.mockResolvedValue(mockReport as any);

      // Act
      const result = await service.findCurrent('123456789', 2024);

      // Assert
      expect(reportRepository.findOne).toHaveBeenCalledWith({
        where: {
          donorNif: '123456789',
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
      await expect(service.findCurrent('123456789', 2024)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findCurrent('123456789', 2024)).rejects.toThrow(
        'No report generated yet',
      );
    });
  });
});
