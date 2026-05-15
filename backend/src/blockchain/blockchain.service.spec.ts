import { Test, TestingModule } from '@nestjs/testing';
import { BlockchainService } from './blockchain.service';
import { CampaignLifecycleChainService } from './campaign-lifecycle-chain.service';
import { DonationChainService } from './donation-chain.service';

describe('BlockchainService', () => {
  let service: BlockchainService;
  let campaignLifecycleChainService: jest.Mocked<CampaignLifecycleChainService>;
  let donationChainService: jest.Mocked<DonationChainService>;

  beforeEach(async () => {
    campaignLifecycleChainService = {
      createCampaignOnBlockchain: jest.fn(),
      releaseCampaignFunds: jest.fn(),
      cancelCampaignOnChain: jest.fn(),
    } as unknown as jest.Mocked<CampaignLifecycleChainService>;

    donationChainService = {
      donateHealCoins: jest.fn(),
    } as unknown as jest.Mocked<DonationChainService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlockchainService,
        {
          provide: CampaignLifecycleChainService,
          useValue: campaignLifecycleChainService,
        },
        {
          provide: DonationChainService,
          useValue: donationChainService,
        },
      ],
    }).compile();

    service = module.get<BlockchainService>(BlockchainService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('delegates campaign creation to CampaignLifecycleChainService', async () => {
    campaignLifecycleChainService.createCampaignOnBlockchain.mockResolvedValue(
      '0xabc',
    );

    const result = await service.createCampaignOnBlockchain('a', 'b', 10);

    expect(result).toBe('0xabc');
    expect(
      campaignLifecycleChainService.createCampaignOnBlockchain,
    ).toHaveBeenCalledWith('a', 'b', 10);
  });

  it('delegates donation to DonationChainService', async () => {
    donationChainService.donateHealCoins.mockResolvedValue('0xtx');

    const result = await service.donateHealCoins('pk', '0x123', 10);

    expect(result).toBe('0xtx');
    expect(donationChainService.donateHealCoins).toHaveBeenCalledWith(
      'pk',
      '0x123',
      10,
    );
  });

  it('delegates fund release and cancel to CampaignLifecycleChainService', async () => {
    campaignLifecycleChainService.releaseCampaignFunds.mockResolvedValue('0xrel');
    campaignLifecycleChainService.cancelCampaignOnChain.mockResolvedValue('0xcan');

    const releaseTx = await service.releaseCampaignFunds('0x123');
    const cancelTx = await service.cancelCampaignOnChain('0x123');

    expect(releaseTx).toBe('0xrel');
    expect(cancelTx).toBe('0xcan');
    expect(campaignLifecycleChainService.releaseCampaignFunds).toHaveBeenCalledWith(
      '0x123',
    );
    expect(campaignLifecycleChainService.cancelCampaignOnChain).toHaveBeenCalledWith(
      '0x123',
    );
  });
});
