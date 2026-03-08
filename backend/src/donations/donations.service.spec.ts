import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BlockchainScannerService } from '../blockchain-scanner/blockchain-scanner.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { Campaign } from '../campaigns/entities/campaign.entity';
import { CampaignStatus } from '../campaigns/enums/campaign-status.enum';
import { Donor } from '../donors/entities/donor.entity';
import { WalletsService } from '../wallets/wallets.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { Donation } from './entities/donation.entity';
import { DonationsService } from './donations.service';
import { LockService } from '../campaigns/lock.service';

describe('DonationsService', () => {
  let service: DonationsService;
  let donationRepository: jest.Mocked<Repository<Donation>>;
  let donorRepository: jest.Mocked<Repository<Donor>>;
  let campaignRepository: jest.Mocked<Repository<Campaign>>;
  let walletsService: jest.Mocked<WalletsService>;
  let blockchainService: jest.Mocked<BlockchainService>;
  let scannerService: jest.Mocked<BlockchainScannerService>;
  let lockService: jest.Mocked<LockService>;

  const mockWallet = {
    id: 'wallet-uuid',
    address: '0x1234567890123456789012345678901234567890',
  };

  const mockDonor = {
    id: 'donor-uuid',
    fiscalId: '123456789',
    wallet: mockWallet,
  };

  const mockCampaign = {
    id: 'campaign-uuid',
    contractAddress: '0xABCDEF1234567890123456789012345678901234',
    status: CampaignStatus.ACTIVE,
  };

  const createDonationDto: CreateDonationDto = {
    campaignId: 'campaign-uuid',
    amount: 25,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonationsService,
        {
          provide: getRepositoryToken(Donation),
          useValue: { create: jest.fn(), save: jest.fn() },
        },
        {
          provide: getRepositoryToken(Donor),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(Campaign),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: WalletsService,
          useValue: { getDecryptedWallet: jest.fn() },
        },
        {
          provide: BlockchainService,
          useValue: { donateHealCoins: jest.fn() },
        },
        {
          provide: BlockchainScannerService,
          useValue: { getBalance: jest.fn() },
        },
        {
          provide: LockService,
          useValue: { tryAcquireLock: jest.fn(), releaseLock: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<DonationsService>(DonationsService);
    donationRepository = module.get(getRepositoryToken(Donation));
    donorRepository = module.get(getRepositoryToken(Donor));
    campaignRepository = module.get(getRepositoryToken(Campaign));
    walletsService = module.get(WalletsService);
    blockchainService = module.get(BlockchainService);
    scannerService = module.get(BlockchainScannerService);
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

  it('should create a confirmed donation with tx hash', async () => {
    donorRepository.findOne.mockResolvedValue(mockDonor as any);
    campaignRepository.findOne.mockResolvedValue(mockCampaign as any);
    walletsService.getDecryptedWallet.mockResolvedValue({
      privateKey: '0xprivatekey',
    } as any);
    scannerService.getBalance.mockResolvedValue('100');
    blockchainService.donateHealCoins.mockResolvedValue('0xtxhash');

    const savedDonation = {
      id: 'donation-uuid',
      amountFiat: 25,
      txHash: '0xtxhash',
      amountToken: 25,
      currency: 'HLC',
      donorNif: '123456789',
      status: 'CONFIRMED',
      donationDate: new Date('2026-03-01T00:00:00.000Z'),
      campaign: mockCampaign,
      donor: mockDonor,
    };

    donationRepository.create.mockReturnValue(savedDonation as any);
    donationRepository.save.mockResolvedValue(savedDonation as any);

    const result = await service.create('donor-uuid', createDonationDto);

    expect(scannerService.getBalance).toHaveBeenCalledWith(mockWallet.address);
    expect(blockchainService.donateHealCoins).toHaveBeenCalledWith(
      '0xprivatekey',
      mockCampaign.contractAddress,
      25,
    );
    expect(result).toMatchObject({
      id: 'donation-uuid',
      txHash: '0xtxhash',
      amountToken: 25,
      amountFiat: 25,
      currency: 'HLC',
      donor: {
        id: 'donor-uuid',
      },
      campaign: {
        id: 'campaign-uuid',
      },
    });
    expect((result as any).donor.wallet).toBeUndefined();
    expect(lockService.releaseLock).toHaveBeenCalledWith(
      expect.anything(),
      'tx_user_donor-uuid',
    );
  });

  it('should throw conflict when donation lock is already acquired', async () => {
    lockService.tryAcquireLock.mockResolvedValue(null);

    await expect(
      service.create('donor-uuid', createDonationDto),
    ).rejects.toThrow(ConflictException);

    expect(donorRepository.findOne).not.toHaveBeenCalled();
    expect(blockchainService.donateHealCoins).not.toHaveBeenCalled();
    expect(lockService.releaseLock).not.toHaveBeenCalled();
  });

  it('should throw when donor has insufficient balance', async () => {
    donorRepository.findOne.mockResolvedValue(mockDonor as any);
    campaignRepository.findOne.mockResolvedValue(mockCampaign as any);
    walletsService.getDecryptedWallet.mockResolvedValue({
      privateKey: '0xprivatekey',
    } as any);
    scannerService.getBalance.mockResolvedValue('10');

    await expect(
      service.create('donor-uuid', createDonationDto),
    ).rejects.toThrow(BadRequestException);

    expect(blockchainService.donateHealCoins).not.toHaveBeenCalled();
    expect(donationRepository.save).not.toHaveBeenCalled();
    expect(lockService.releaseLock).toHaveBeenCalledWith(
      expect.anything(),
      'tx_user_donor-uuid',
    );
  });

  it('should throw when campaign is not found', async () => {
    donorRepository.findOne.mockResolvedValue(mockDonor as any);
    campaignRepository.findOne.mockResolvedValue(null);

    await expect(
      service.create('donor-uuid', createDonationDto),
    ).rejects.toThrow(NotFoundException);

    expect(blockchainService.donateHealCoins).not.toHaveBeenCalled();
    expect(donationRepository.save).not.toHaveBeenCalled();
    expect(lockService.releaseLock).toHaveBeenCalledWith(
      expect.anything(),
      'tx_user_donor-uuid',
    );
  });

  it('should throw conflict when campaign is cancelled', async () => {
    donorRepository.findOne.mockResolvedValue(mockDonor as any);
    campaignRepository.findOne.mockResolvedValue({
      ...mockCampaign,
      status: CampaignStatus.CANCELLED,
    } as any);

    await expect(
      service.create('donor-uuid', createDonationDto),
    ).rejects.toThrow(ConflictException);

    expect(walletsService.getDecryptedWallet).not.toHaveBeenCalled();
    expect(blockchainService.donateHealCoins).not.toHaveBeenCalled();
    expect(lockService.releaseLock).toHaveBeenCalledWith(
      expect.anything(),
      'tx_user_donor-uuid',
    );
  });
});
