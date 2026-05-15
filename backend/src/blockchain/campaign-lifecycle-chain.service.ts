import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ethers } from 'ethers';
import { BlockchainContractFactory } from './blockchain-contract.factory';

@Injectable()
export class CampaignLifecycleChainService {
  private readonly logger = new Logger(CampaignLifecycleChainService.name);

  constructor(
    private readonly blockchainContractFactory: BlockchainContractFactory,
  ) {}

  async createCampaignOnBlockchain(
    title: string,
    description: string,
    targetAmount: number,
  ): Promise<string> {
    try {
      this.logger.log(`Starting blockchain transaction for: ${title}`);
      const targetInWei = ethers.parseEther(targetAmount.toString());

      const factoryContract =
        this.blockchainContractFactory.getFactoryWriteContract();
      const tx = await factoryContract.createProject(
        title,
        description,
        targetInWei,
      );

      this.logger.debug(`Transaction sent: ${tx.hash}`);
      const receipt = await tx.wait();

      const log = receipt.logs.find((entry: any) => {
        try {
          return factoryContract.interface.parseLog(entry)?.name === 'ProjectCreated';
        } catch {
          return false;
        }
      });

      if (!log) {
        throw new Error('ProjectCreated event not found');
      }

      const parsedLog = factoryContract.interface.parseLog(log);
      const newCampaignAddress = parsedLog?.args[0];

      this.logger.log(`Smart Contract deployed at: ${newCampaignAddress}`);
      return newCampaignAddress;
    } catch (error) {
      this.logger.error('Blockchain Error', error);
      throw new InternalServerErrorException(
        'Failed to create campaign on Blockchain',
      );
    }
  }

  async releaseCampaignFunds(campaignContractAddress: string): Promise<string> {
    try {
      if (!ethers.isAddress(campaignContractAddress)) {
        throw new BadRequestException('Invalid campaign contract address.');
      }

      const healTokenContract =
        this.blockchainContractFactory.getHealTokenReadContract();

      const campaignBalance = (await healTokenContract.balanceOf(
        campaignContractAddress,
      )) as bigint;

      if (campaignBalance <= 0n) {
        throw new BadRequestException(
          'Campaign has no token funds to release.',
        );
      }

      const campaignContract = this.blockchainContractFactory.getProjectWriteContract(
        campaignContractAddress,
        this.blockchainContractFactory.getAdminWallet(),
      );

      const tx = await campaignContract.withdrawToken(
        this.blockchainContractFactory.getHealTokenAddress(),
        campaignBalance,
      );

      await tx.wait();
      return tx.hash;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to release campaign funds on Blockchain.',
      );
    }
  }

  async cancelCampaignOnChain(campaignContractAddress: string): Promise<string> {
    try {
      if (!ethers.isAddress(campaignContractAddress)) {
        throw new BadRequestException('Invalid campaign contract address.');
      }

      const campaignContract = this.blockchainContractFactory.getProjectWriteContract(
        campaignContractAddress,
        this.blockchainContractFactory.getAdminWallet(),
      );

      const tx = await campaignContract.cancelCampaign();

      await tx.wait();
      return tx.hash;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to cancel campaign on Blockchain.',
      );
    }
  }
}
