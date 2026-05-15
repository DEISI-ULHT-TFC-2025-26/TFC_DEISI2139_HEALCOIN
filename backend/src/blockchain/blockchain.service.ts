import { Injectable } from '@nestjs/common';
import { CampaignLifecycleChainService } from './campaign-lifecycle-chain.service';
import { DonationChainService } from './donation-chain.service';

/**
 * EXAMPLE: How to use WalletsService to decrypt and sign transactions
 *
 * When you need to sign a donation transaction from a user's custodial wallet:
 *
 * 1. Inject WalletsService in this service
 * 2. Get the decrypted wallet:
 *    const userWallet = await this.walletsService.getDecryptedWallet(walletId, this.provider);
 * 3. Use it to sign transactions:
 *    const donationContract = new ethers.Contract(campaignAddress, ABI, userWallet);
 *    const tx = await donationContract.donate(tokenAddress, amount);
 *
 * SECURITY: Never log or expose the decrypted private key!
 */

@Injectable()
export class BlockchainService {

  constructor(
    private readonly campaignLifecycleChainService: CampaignLifecycleChainService,
    private readonly donationChainService: DonationChainService,
  ) {}

  async createCampaignOnBlockchain(
    title: string,
    description: string,
    targetAmount: number,
  ): Promise<string> {
    return this.campaignLifecycleChainService.createCampaignOnBlockchain(
      title,
      description,
      targetAmount,
    );
  }

  async donateHealCoins(
    donorPrivateKey: string,
    campaignContractAddress: string,
    amount: number | string,
  ): Promise<string> {
    return this.donationChainService.donateHealCoins(
      donorPrivateKey,
      campaignContractAddress,
      amount,
    );
  }

  async releaseCampaignFunds(campaignContractAddress: string): Promise<string> {
    return this.campaignLifecycleChainService.releaseCampaignFunds(
      campaignContractAddress,
    );
  }

  async cancelCampaignOnChain(
    campaignContractAddress: string,
  ): Promise<string> {
    return this.campaignLifecycleChainService.cancelCampaignOnChain(
      campaignContractAddress,
    );
  }
}
