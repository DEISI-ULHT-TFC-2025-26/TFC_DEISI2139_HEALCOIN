import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DonationChainService } from './donation-chain.service';
import { BlockchainContractFactory } from './blockchain-contract.factory';
import { GasSponsorshipService } from './gas-sponsorship.service';
import { BlockchainErrorMapper } from './blockchain-error.mapper';

describe('DonationChainService', () => {
  let service: DonationChainService;
  let blockchainContractFactory: {
    getProvider: jest.Mock;
    getHealTokenWriteContract: jest.Mock;
    getProjectWriteContract: jest.Mock;
    getHealTokenAddress: jest.Mock;
  };
  let gasSponsorshipService: {
    ensureGasBalanceForDonation: jest.Mock;
  };
  let blockchainErrorMapper: {
    mapDonationError: jest.Mock;
  };

  const validCampaignAddress = '0x0000000000000000000000000000000000000002';
  const validPrivateKey =
    '0x59c6995e998f97a5a0044966f0945382dbecf6f42f2cb4b2f2f5c8f6e7d7a111';

  beforeEach(async () => {
    blockchainContractFactory = {
      getProvider: jest.fn().mockReturnValue({}),
      getHealTokenWriteContract: jest.fn(),
      getProjectWriteContract: jest.fn(),
      getHealTokenAddress: jest
        .fn()
        .mockReturnValue('0x0000000000000000000000000000000000000001'),
    };

    gasSponsorshipService = {
      ensureGasBalanceForDonation: jest.fn().mockResolvedValue(undefined),
    };

    blockchainErrorMapper = {
      mapDonationError: jest.fn((error: unknown) => {
        throw error;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonationChainService,
        {
          provide: BlockchainContractFactory,
          useValue: blockchainContractFactory,
        },
        {
          provide: GasSponsorshipService,
          useValue: gasSponsorshipService,
        },
        {
          provide: BlockchainErrorMapper,
          useValue: blockchainErrorMapper,
        },
      ],
    }).compile();

    service = module.get<DonationChainService>(DonationChainService);
  });

  it('executes donation without approve when allowance is sufficient', async () => {
    const tokenContract = {
      allowance: jest.fn().mockResolvedValue(ethers.parseUnits('10', 18)),
      approve: jest.fn(),
    };

    const campaignContract = {
      donate: jest.fn().mockResolvedValue({
        hash: '0xdonate',
        wait: jest.fn().mockResolvedValue({ status: 1 }),
      }),
    };

    blockchainContractFactory.getHealTokenWriteContract.mockReturnValue(
      tokenContract,
    );
    blockchainContractFactory.getProjectWriteContract.mockReturnValue(
      campaignContract,
    );

    const result = await service.donateHealCoins(
      validPrivateKey,
      validCampaignAddress,
      10,
    );

    expect(result).toBe('0xdonate');
    expect(tokenContract.approve).not.toHaveBeenCalled();
    expect(gasSponsorshipService.ensureGasBalanceForDonation).toHaveBeenCalled();
  });

  it('executes approve before donate when allowance is insufficient', async () => {
    const tokenContract = {
      allowance: jest.fn().mockResolvedValue(0n),
      approve: jest.fn().mockResolvedValue({
        wait: jest.fn().mockResolvedValue({ status: 1 }),
      }),
    };

    const campaignContract = {
      donate: jest.fn().mockResolvedValue({
        hash: '0xdonate2',
        wait: jest.fn().mockResolvedValue({ status: 1 }),
      }),
    };

    blockchainContractFactory.getHealTokenWriteContract.mockReturnValue(
      tokenContract,
    );
    blockchainContractFactory.getProjectWriteContract.mockReturnValue(
      campaignContract,
    );

    const result = await service.donateHealCoins(
      validPrivateKey,
      validCampaignAddress,
      '2',
    );

    expect(result).toBe('0xdonate2');
    expect(tokenContract.approve).toHaveBeenCalled();
  });

  it('maps invalid amount and invalid address errors through BlockchainErrorMapper', async () => {
    blockchainErrorMapper.mapDonationError.mockImplementation((error: unknown) => {
      throw error;
    });

    await expect(
      service.donateHealCoins(validPrivateKey, validCampaignAddress, 0),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.donateHealCoins(validPrivateKey, 'invalid', 1),
    ).rejects.toThrow(BadRequestException);

    expect(blockchainErrorMapper.mapDonationError).toHaveBeenCalled();
  });

  it('delegates unexpected errors to BlockchainErrorMapper', async () => {
    blockchainContractFactory.getHealTokenWriteContract.mockImplementation(() => {
      throw new Error('unexpected');
    });

    blockchainErrorMapper.mapDonationError.mockImplementation(() => {
      throw new ConflictException('mapped');
    });

    await expect(
      service.donateHealCoins(validPrivateKey, validCampaignAddress, 1),
    ).rejects.toThrow(ConflictException);

    expect(blockchainErrorMapper.mapDonationError).toHaveBeenCalled();
  });
});

import { ethers } from 'ethers';
