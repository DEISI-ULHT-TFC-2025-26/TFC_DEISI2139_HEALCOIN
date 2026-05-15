import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ethers } from 'ethers';
import { BlockchainService } from './blockchain.service';
import { BlockchainConfigService } from './blockchain-config.service';
import { GasSponsorshipLimit } from './entities/gas-sponsorship-limit.entity';

describe('BlockchainService', () => {
  let service: BlockchainService;
  let blockchainConfigService: {
    getProvider: jest.Mock;
    getAdminWallet: jest.Mock;
    getRequiredConfig: jest.Mock;
    getStringConfig: jest.Mock;
    getNumberConfig: jest.Mock;
    getBooleanConfig: jest.Mock;
  };
  let sponsorshipRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };

  beforeEach(async () => {
    blockchainConfigService = {
      getProvider: jest.fn(),
      getAdminWallet: jest.fn(),
      getRequiredConfig: jest.fn(),
      getStringConfig: jest.fn(),
      getNumberConfig: jest.fn(),
      getBooleanConfig: jest.fn(),
    };

    sponsorshipRepo = {
      findOne: jest.fn(),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => value),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlockchainService,
        {
          provide: BlockchainConfigService,
          useValue: blockchainConfigService,
        },
        {
          provide: getRepositoryToken(GasSponsorshipLimit),
          useValue: sponsorshipRepo,
        },
      ],
    }).compile();

    service = module.get<BlockchainService>(BlockchainService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('sponsors gas when donor has insufficient native balance and sponsorship is enabled', async () => {
    const donorAddress = '0xBDBdD0157374d79089a2AEb624F4a0461E7CcA37';
    const sendTransaction = jest.fn().mockResolvedValue({
      hash: '0xtopup',
      wait: jest.fn().mockResolvedValue({ status: 1 }),
    });

    blockchainConfigService.getBooleanConfig.mockImplementation((key: string, fallback: boolean) => {
      const values: Record<string, string> = {
        ENABLE_GAS_SPONSORSHIP: 'true',
      };
      return values[key] ? values[key] === 'true' : fallback;
    });
    blockchainConfigService.getStringConfig.mockImplementation((key: string, fallback: string) => {
      const values: Record<string, string> = {
        GAS_MIN_REQUIRED_POL: '0.005',
        GAS_TOPUP_AMOUNT_POL: '0.02',
      };
      return values[key] ?? fallback;
    });
    blockchainConfigService.getNumberConfig.mockImplementation((key: string, fallback: number) => {
      const values: Record<string, number> = {
        GAS_TOPUP_COOLDOWN_SECONDS: 600,
        GAS_TOPUP_MAX_PER_DAY: 3,
      };
      return values[key] ?? fallback;
    });

    (service as any).provider = {
      getBalance: jest
        .fn()
        .mockResolvedValueOnce(0n)
        .mockResolvedValueOnce(ethers.parseEther('0.02')),
    };
    (service as any).wallet = {
      sendTransaction,
    };
    sponsorshipRepo.findOne.mockResolvedValue(null);

    const signerWallet = {
      getAddress: jest.fn().mockResolvedValue(donorAddress),
    } as any;

    await expect(
      (service as any).ensureGasBalanceForDonation(signerWallet),
    ).resolves.toBeUndefined();

    expect(sendTransaction).toHaveBeenCalledWith({
      to: donorAddress,
      value: ethers.parseEther('0.02'),
    });
    expect(sponsorshipRepo.save).toHaveBeenCalled();
  });

  it('throws insufficient gas when sponsorship is disabled', async () => {
    blockchainConfigService.getBooleanConfig.mockReturnValue(false);
    blockchainConfigService.getStringConfig.mockImplementation((key: string, fallback: string) => {
      if (key === 'GAS_MIN_REQUIRED_POL') {
        return '0.005';
      }
      return fallback;
    });

    (service as any).provider = {
      getBalance: jest.fn().mockResolvedValue(0n),
    };
    sponsorshipRepo.findOne.mockResolvedValue(null);

    const signerWallet = {
      getAddress: jest.fn().mockResolvedValue(
        '0xBDBdD0157374d79089a2AEb624F4a0461E7CcA37',
      ),
    } as any;

    await expect(
      (service as any).ensureGasBalanceForDonation(signerWallet),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces cooldown between gas sponsorship top-ups', async () => {
    const donorAddress = '0xBDBdD0157374d79089a2AEb624F4a0461E7CcA37';
    const sendTransaction = jest.fn().mockResolvedValue({
      hash: '0xtopup',
      wait: jest.fn().mockResolvedValue({ status: 1 }),
    });

    blockchainConfigService.getBooleanConfig.mockReturnValue(true);
    blockchainConfigService.getStringConfig.mockImplementation((key: string, fallback: string) => {
      const values: Record<string, string> = {
        GAS_MIN_REQUIRED_POL: '0.005',
        GAS_TOPUP_AMOUNT_POL: '0.02',
      };
      return values[key] ?? fallback;
    });
    blockchainConfigService.getNumberConfig.mockImplementation((key: string, fallback: number) => {
      const values: Record<string, number> = {
        GAS_TOPUP_COOLDOWN_SECONDS: 3600,
        GAS_TOPUP_MAX_PER_DAY: 3,
      };
      return values[key] ?? fallback;
    });

    (service as any).provider = {
      getBalance: jest
        .fn()
        .mockResolvedValueOnce(0n)
        .mockResolvedValueOnce(ethers.parseEther('0.02'))
        .mockResolvedValueOnce(0n),
    };
    (service as any).wallet = {
      sendTransaction,
    };
    sponsorshipRepo.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        walletAddress: donorAddress,
        topUpCount: 1,
        windowStartAt: new Date(),
        lastTopUpAt: new Date(),
      });

    const signerWallet = {
      getAddress: jest.fn().mockResolvedValue(donorAddress),
    } as any;

    await expect(
      (service as any).ensureGasBalanceForDonation(signerWallet),
    ).resolves.toBeUndefined();

    await expect(
      (service as any).ensureGasBalanceForDonation(signerWallet),
    ).rejects.toThrow(BadRequestException);
  });
});
