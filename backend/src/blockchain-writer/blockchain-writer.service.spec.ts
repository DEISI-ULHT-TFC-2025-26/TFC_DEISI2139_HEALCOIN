import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BlockchainWriterService } from './blockchain-writer.service';
import { BlockchainContractFactory } from '../blockchain/blockchain-contract.factory';

describe('BlockchainWriterService', () => {
  let service: BlockchainWriterService;
  let blockchainContractFactory: {
    getAdminWallet: jest.Mock;
    getHealTokenWriteContract: jest.Mock;
  };

  beforeEach(async () => {
    blockchainContractFactory = {
      getAdminWallet: jest.fn().mockReturnValue({ id: 'admin-wallet' }),
      getHealTokenWriteContract: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlockchainWriterService,
        {
          provide: BlockchainContractFactory,
          useValue: blockchainContractFactory,
        },
      ],
    }).compile();

    service = module.get<BlockchainWriterService>(BlockchainWriterService);
  });

  it('mints heal coins and returns transaction hash', async () => {
    const mint = jest.fn().mockResolvedValue({
      hash: '0xmint',
      wait: jest.fn().mockResolvedValue({ status: 1 }),
    });

    blockchainContractFactory.getHealTokenWriteContract.mockReturnValue({
      mint,
    });

    const result = await service.mintHealCoins(
      '0x0000000000000000000000000000000000000002',
      '10',
    );

    expect(result).toBe('0xmint');
    expect(blockchainContractFactory.getAdminWallet).toHaveBeenCalled();
    expect(blockchainContractFactory.getHealTokenWriteContract).toHaveBeenCalled();
  });

  it('throws InternalServerErrorException when mint fails', async () => {
    blockchainContractFactory.getHealTokenWriteContract.mockReturnValue({
      mint: jest.fn().mockRejectedValue(new Error('mint failed')),
    });

    await expect(
      service.mintHealCoins('0x0000000000000000000000000000000000000002', '1'),
    ).rejects.toThrow(InternalServerErrorException);
  });
});
