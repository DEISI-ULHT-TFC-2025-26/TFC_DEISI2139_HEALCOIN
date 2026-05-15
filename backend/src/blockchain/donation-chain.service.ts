import { BadRequestException, Injectable } from '@nestjs/common';
import { ethers } from 'ethers';
import { BlockchainContractFactory } from './blockchain-contract.factory';
import { BlockchainErrorMapper } from './blockchain-error.mapper';
import { GasSponsorshipService } from './gas-sponsorship.service';

@Injectable()
export class DonationChainService {
  constructor(
    private readonly blockchainContractFactory: BlockchainContractFactory,
    private readonly gasSponsorshipService: GasSponsorshipService,
    private readonly blockchainErrorMapper: BlockchainErrorMapper,
  ) {}

  async donateHealCoins(
    donorPrivateKey: string,
    campaignContractAddress: string,
    amount: number | string,
  ): Promise<string> {
    try {
      const normalizedAmount = Number(amount);
      if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
        throw new BadRequestException('Amount must be a positive number.');
      }

      if (!ethers.isAddress(campaignContractAddress)) {
        throw new BadRequestException('Invalid campaign contract address.');
      }

      const provider = this.blockchainContractFactory.getProvider();
      const signerWallet = new ethers.Wallet(donorPrivateKey, provider);
      const healTokenContract = this.blockchainContractFactory.getHealTokenWriteContract(
        signerWallet,
      );

      await this.gasSponsorshipService.ensureGasBalanceForDonation(signerWallet);

      const amountInWei = ethers.parseUnits(normalizedAmount.toString(), 18);
      const signerAddress = await signerWallet.getAddress();
      const allowance = (await healTokenContract.allowance(
        signerAddress,
        campaignContractAddress,
      )) as bigint;

      if (allowance < amountInWei) {
        const approveTx = await healTokenContract.approve(
          campaignContractAddress,
          amountInWei,
        );
        await approveTx.wait();
      }

      const campaignContract = this.blockchainContractFactory.getProjectWriteContract(
        campaignContractAddress,
        signerWallet,
      );

      const tx = await campaignContract.donate(
        this.blockchainContractFactory.getHealTokenAddress(),
        amountInWei,
      );

      await tx.wait();
      return tx.hash;
    } catch (error) {
      this.blockchainErrorMapper.mapDonationError(error);
    }
  }
}
