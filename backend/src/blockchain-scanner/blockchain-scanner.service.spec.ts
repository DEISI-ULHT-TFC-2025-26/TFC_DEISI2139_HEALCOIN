import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BlockchainScannerService } from './blockchain-scanner.service';
import { BlockchainContractFactory } from '../blockchain/blockchain-contract.factory';

describe('BlockchainScannerService', () => {
  let service: BlockchainScannerService;
  let configService: {
    get: jest.Mock;
  };
  let blockchainContractFactory: {
    getProvider: jest.Mock;
    getHealTokenReadContract: jest.Mock;
  };

  beforeEach(async () => {
    configService = {
      get: jest.fn(),
    };

    blockchainContractFactory = {
      getProvider: jest.fn(),
      getHealTokenReadContract: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlockchainScannerService,
        {
          provide: ConfigService,
          useValue: configService,
        },
        {
          provide: BlockchainContractFactory,
          useValue: blockchainContractFactory,
        },
      ],
    }).compile();

    service = module.get<BlockchainScannerService>(BlockchainScannerService);
  });

  it('does not initialize contracts when token address is missing', () => {
    configService.get.mockReturnValue(undefined);

    service.onModuleInit();

    expect(blockchainContractFactory.getProvider).not.toHaveBeenCalled();
    expect(
      blockchainContractFactory.getHealTokenReadContract,
    ).not.toHaveBeenCalled();
  });

  it('initializes provider/contract and reads token + native balances', async () => {
    configService.get.mockImplementation((key: string) => {
      if (key === 'HEAL_TOKEN_ADDRESS') {
        return '0x0000000000000000000000000000000000000001';
      }
      if (key === 'NATIVE_TOKEN_SYMBOL') {
        return 'POL';
      }
      return undefined;
    });

    blockchainContractFactory.getProvider.mockReturnValue({
      getBalance: jest.fn().mockResolvedValue(1000000000000000000n),
    });

    blockchainContractFactory.getHealTokenReadContract.mockReturnValue({
      balanceOf: jest.fn().mockResolvedValue(2000000000000000000n),
    });

    service.onModuleInit();

    const tokenBalance = await service.getBalance(
      '0x0000000000000000000000000000000000000002',
    );
    const nativeBalance = await service.getNativeBalance(
      '0x0000000000000000000000000000000000000002',
    );

    expect(tokenBalance).toBe('2.0');
    expect(nativeBalance).toBe('1.0');
    expect(service.getNativeSymbol()).toBe('POL');
  });

  it('throws InternalServerErrorException for token/native read failures', async () => {
    configService.get.mockImplementation((key: string) => {
      if (key === 'HEAL_TOKEN_ADDRESS') {
        return '0x0000000000000000000000000000000000000001';
      }
      return undefined;
    });

    blockchainContractFactory.getProvider.mockReturnValue({
      getBalance: jest.fn().mockRejectedValue(new Error('fail native')),
    });
    blockchainContractFactory.getHealTokenReadContract.mockReturnValue({
      balanceOf: jest.fn().mockRejectedValue(new Error('fail token')),
    });

    service.onModuleInit();

    await expect(
      service.getBalance('0x0000000000000000000000000000000000000002'),
    ).rejects.toThrow(InternalServerErrorException);

    await expect(
      service.getNativeBalance('0x0000000000000000000000000000000000000002'),
    ).rejects.toThrow(InternalServerErrorException);

    expect(service.getNativeSymbol()).toBe('ETH');
  });
});
