import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CampaignLifecycleChainService } from './campaign-lifecycle-chain.service';
import { BlockchainContractFactory } from './blockchain-contract.factory';

describe('CampaignLifecycleChainService', () => {
  let service: CampaignLifecycleChainService;
  let blockchainContractFactory: {
    getFactoryWriteContract: jest.Mock;
    getHealTokenReadContract: jest.Mock;
    getProjectWriteContract: jest.Mock;
    getAdminWallet: jest.Mock;
    getHealTokenAddress: jest.Mock;
  };

  beforeEach(async () => {
    blockchainContractFactory = {
      getFactoryWriteContract: jest.fn(),
      getHealTokenReadContract: jest.fn(),
      getProjectWriteContract: jest.fn(),
      getAdminWallet: jest.fn(),
      getHealTokenAddress: jest.fn().mockReturnValue(
        '0x0000000000000000000000000000000000000001',
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignLifecycleChainService,
        {
          provide: BlockchainContractFactory,
          useValue: blockchainContractFactory,
        },
      ],
    }).compile();

    service = module.get<CampaignLifecycleChainService>(
      CampaignLifecycleChainService,
    );
  });

  it('creates campaign on chain and returns new campaign address', async () => {
    const parseLog = jest.fn().mockReturnValue({
      name: 'ProjectCreated',
      args: ['0x0000000000000000000000000000000000000abc'],
    });

    blockchainContractFactory.getFactoryWriteContract.mockReturnValue({
      createProject: jest.fn().mockResolvedValue({
        hash: '0xtx',
        wait: jest.fn().mockResolvedValue({ logs: [{ id: 1 }] }),
      }),
      interface: {
        parseLog,
      },
    });

    const result = await service.createCampaignOnBlockchain('t', 'd', 100);

    expect(result).toBe('0x0000000000000000000000000000000000000abc');
  });

  it('throws internal server error when project created event is not found', async () => {
    const parseLog = jest.fn().mockReturnValue({ name: 'OtherEvent' });

    blockchainContractFactory.getFactoryWriteContract.mockReturnValue({
      createProject: jest.fn().mockResolvedValue({
        hash: '0xtx',
        wait: jest.fn().mockResolvedValue({ logs: [{ id: 1 }] }),
      }),
      interface: {
        parseLog,
      },
    });

    await expect(
      service.createCampaignOnBlockchain('t', 'd', 100),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it('releases campaign funds on valid campaign with positive balance', async () => {
    blockchainContractFactory.getHealTokenReadContract.mockReturnValue({
      balanceOf: jest.fn().mockResolvedValue(1000n),
    });

    blockchainContractFactory.getAdminWallet.mockReturnValue({});
    blockchainContractFactory.getProjectWriteContract.mockReturnValue({
      withdrawToken: jest.fn().mockResolvedValue({
        hash: '0xrelease',
        wait: jest.fn().mockResolvedValue({ status: 1 }),
      }),
    });

    const result = await service.releaseCampaignFunds(
      '0x0000000000000000000000000000000000000002',
    );

    expect(result).toBe('0xrelease');
  });

  it('throws bad request when release is requested for invalid address or empty balance', async () => {
    await expect(service.releaseCampaignFunds('invalid')).rejects.toThrow(
      BadRequestException,
    );

    blockchainContractFactory.getHealTokenReadContract.mockReturnValue({
      balanceOf: jest.fn().mockResolvedValue(0n),
    });

    await expect(
      service.releaseCampaignFunds('0x0000000000000000000000000000000000000002'),
    ).rejects.toThrow(BadRequestException);
  });

  it('cancels campaign on chain for valid address', async () => {
    blockchainContractFactory.getAdminWallet.mockReturnValue({});
    blockchainContractFactory.getProjectWriteContract.mockReturnValue({
      cancelCampaign: jest.fn().mockResolvedValue({
        hash: '0xcancel',
        wait: jest.fn().mockResolvedValue({ status: 1 }),
      }),
    });

    const result = await service.cancelCampaignOnChain(
      '0x0000000000000000000000000000000000000002',
    );

    expect(result).toBe('0xcancel');
  });

  it('throws internal server error when cancel operation fails unexpectedly', async () => {
    blockchainContractFactory.getAdminWallet.mockReturnValue({});
    blockchainContractFactory.getProjectWriteContract.mockImplementation(() => {
      throw new Error('unexpected');
    });

    await expect(
      service.cancelCampaignOnChain('0x0000000000000000000000000000000000000002'),
    ).rejects.toThrow(InternalServerErrorException);
  });
});
