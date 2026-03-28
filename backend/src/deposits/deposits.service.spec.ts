import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LockService } from '../campaigns/lock.service';
import { BlockchainWriterService } from '../blockchain-writer/blockchain-writer.service';
import { DonorsService } from '../donors/donors.service';
import { Deposit } from './entities/deposit.entity';
import { DepositsService } from './deposits.service';

describe('DepositsService', () => {
  let service: DepositsService;
  let depositRepository: jest.Mocked<Repository<Deposit>>;
  let blockchainWriterService: jest.Mocked<BlockchainWriterService>;
  let lockService: jest.Mocked<LockService>;

  const createMockDeposit = (): Deposit => ({
    id: 'dep-1',
    donorId: 'donor-1',
    walletAddress: '0x1111111111111111111111111111111111111111',
    fiatAmount: 50,
    tokenAmount: 50,
    transactionHash: '',
    status: 'PENDING',
    createdAt: new Date('2026-03-08T10:00:00.000Z'),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DepositsService,
        {
          provide: getRepositoryToken(Deposit),
          useValue: {
            create: jest.fn(),
            findOneBy: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: BlockchainWriterService,
          useValue: { mintHealCoins: jest.fn() },
        },
        {
          provide: DonorsService,
          useValue: { getWalletByDonorId: jest.fn() },
        },
        {
          provide: LockService,
          useValue: { tryAcquireLock: jest.fn(), releaseLock: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<DepositsService>(DepositsService);
    depositRepository = module.get(getRepositoryToken(Deposit));
    blockchainWriterService = module.get(BlockchainWriterService);
    lockService = module.get(LockService);

    lockService.tryAcquireLock.mockResolvedValue({} as any);
    lockService.releaseLock.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should throw conflict when mint lock is already acquired', async () => {
    const mockDeposit = createMockDeposit();
    depositRepository.findOneBy.mockResolvedValue(mockDeposit);
    lockService.tryAcquireLock.mockResolvedValue(null);

    await expect(service.approveTopUp('dep-1')).rejects.toThrow(
      ConflictException,
    );

    expect(blockchainWriterService.mintHealCoins).not.toHaveBeenCalled();
    expect(lockService.releaseLock).not.toHaveBeenCalled();
  });

  it('should mint and complete pending deposit', async () => {
    const mockDeposit = createMockDeposit();
    depositRepository.findOneBy
      .mockResolvedValueOnce(mockDeposit)
      .mockResolvedValueOnce(mockDeposit);
    blockchainWriterService.mintHealCoins.mockResolvedValue('0xtx123');
    depositRepository.save.mockResolvedValue({
      ...mockDeposit,
      status: 'COMPLETED',
      transactionHash: '0xtx123',
    });

    const result = await service.approveTopUp('dep-1');

    expect(blockchainWriterService.mintHealCoins).toHaveBeenCalledWith(
      mockDeposit.walletAddress,
      '50',
    );
    expect(result.status).toBe('COMPLETED');
    expect(result.transactionHash).toBe('0xtx123');
    expect(lockService.releaseLock).toHaveBeenCalledWith(
      expect.anything(),
      'mint_user_donor-1',
    );
  });

  it('should throw when deposit is not found before lock', async () => {
    depositRepository.findOneBy.mockResolvedValue(null);

    await expect(service.approveTopUp('missing')).rejects.toThrow(
      NotFoundException,
    );

    expect(lockService.tryAcquireLock).not.toHaveBeenCalled();
    expect(blockchainWriterService.mintHealCoins).not.toHaveBeenCalled();
  });

  it('should throw when deposit is no longer pending', async () => {
    const mockDeposit = createMockDeposit();
    depositRepository.findOneBy
      .mockResolvedValueOnce(mockDeposit)
      .mockResolvedValueOnce({ ...mockDeposit, status: 'COMPLETED' });

    await expect(service.approveTopUp('dep-1')).rejects.toThrow(
      BadRequestException,
    );

    expect(blockchainWriterService.mintHealCoins).not.toHaveBeenCalled();
    expect(lockService.releaseLock).toHaveBeenCalledWith(
      expect.anything(),
      'mint_user_donor-1',
    );
  });

  it('should map mint failure to internal server error', async () => {
    const mockDeposit = createMockDeposit();
    depositRepository.findOneBy
      .mockResolvedValueOnce(mockDeposit)
      .mockResolvedValueOnce(mockDeposit);
    blockchainWriterService.mintHealCoins.mockRejectedValue(
      new Error('mint failed'),
    );

    await expect(service.approveTopUp('dep-1')).rejects.toThrow(
      InternalServerErrorException,
    );

    expect(lockService.releaseLock).toHaveBeenCalledWith(
      expect.anything(),
      'mint_user_donor-1',
    );
  });
});
