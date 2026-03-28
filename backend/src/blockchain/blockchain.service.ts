import {
  Injectable,
  OnModuleInit,
  InternalServerErrorException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers, Contract, JsonRpcProvider, Wallet } from 'ethers';
import * as HealTokenABI from '../shared/abis/heal-token.abi.json';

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

const FACTORY_ABI = [
  'function createProject(string _patientId, string _treatmentType, uint256 _fundingGoal) external returns (address)',
  'event ProjectCreated(address indexed projectAddress, string patientId)',
];

const PROJECT_ABI = [
  'function donate(address _token, uint256 _amount) external',
  'function withdrawToken(address _token, uint256 _amount) external',
  'function cancelCampaign() external',
];

@Injectable()
export class BlockchainService implements OnModuleInit {
  private provider: JsonRpcProvider;
  private wallet: Wallet;
  private factoryContract: Contract;
  private healTokenAddress: string;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const rpcUrl =
      this.configService.get<string>('BLOCKCHAIN_RPC_URL') ||
      'http://hardhat:8545';
    this.provider = new ethers.JsonRpcProvider(rpcUrl);

    const privateKey = this.configService.get<string>('ADMIN_PRIVATE_KEY');
    if (!privateKey) throw new Error('ADMIN_PRIVATE_KEY is missing in env');

    this.wallet = new ethers.Wallet(privateKey, this.provider);

    const factoryAddress = this.configService.get<string>(
      'FACTORY_CONTRACT_ADDRESS',
    );
    if (!factoryAddress)
      throw new Error('FACTORY_CONTRACT_ADDRESS is missing in env');

    this.factoryContract = new ethers.Contract(
      factoryAddress,
      FACTORY_ABI,
      this.wallet,
    );

    const tokenAddress = this.configService.get<string>('HEAL_TOKEN_ADDRESS');
    if (!tokenAddress) {
      throw new Error('HEAL_TOKEN_ADDRESS is missing in env');
    }
    this.healTokenAddress = tokenAddress;

    console.log(`🔗 Connected to Factory at: ${factoryAddress}`);
  }

  async createCampaignOnBlockchain(
    title: string,
    description: string,
    targetAmount: number,
  ): Promise<string> {
    try {
      console.log(`📢 Starting blockchain transaction for: ${title}`);

      const targetInWei = ethers.parseEther(targetAmount.toString());

      const tx = await this.factoryContract.createProject(
        title,
        description,
        targetInWei,
      );

      console.log(`⏳ Transaction sent: ${tx.hash}`);
      const receipt = await tx.wait();

      const log = receipt.logs.find((log: any) => {
        try {
          return (
            this.factoryContract.interface.parseLog(log)?.name ===
            'ProjectCreated'
          );
        } catch (e) {
          return false;
        }
      });

      if (!log) throw new Error('ProjectCreated event not found');

      const parsedLog = this.factoryContract.interface.parseLog(log);
      const newCampaignAddress = parsedLog?.args[0];

      console.log(`✅ Smart Contract deployed at: ${newCampaignAddress}`);
      return newCampaignAddress;
    } catch (error) {
      console.error('❌ Blockchain Error:', error);
      throw new InternalServerErrorException(
        'Failed to create campaign on Blockchain',
      );
    }
  }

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

      const signerWallet = new ethers.Wallet(donorPrivateKey, this.provider);
      const tokenAbi = HealTokenABI.abi ? HealTokenABI.abi : HealTokenABI;
      const healTokenContract = new ethers.Contract(
        this.healTokenAddress,
        tokenAbi as any,
        signerWallet,
      );

      if (!ethers.isAddress(campaignContractAddress)) {
        throw new BadRequestException('Invalid campaign contract address.');
      }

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

      const campaignContract = new ethers.Contract(
        campaignContractAddress,
        PROJECT_ABI,
        signerWallet,
      );

      const tx = await campaignContract.donate(
        this.healTokenAddress,
        amountInWei,
      );

      await tx.wait();
      return tx.hash;
    } catch (error: any) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      const rawMessage = this.getBlockchainErrorMessage(error);

      const insufficientFundsError =
        error?.code === 'INSUFFICIENT_FUNDS' ||
        rawMessage.includes('insufficient funds') ||
        rawMessage.includes("sender doesn't have enough funds");

      if (insufficientFundsError) {
        throw new BadRequestException(
          'Insufficient native token balance for gas fees. Please top up the wallet with network native coin and retry.',
        );
      }

      if (rawMessage.includes('campaign cancelled')) {
        throw new ConflictException(
          'Campaign is cancelled and does not accept donations.',
        );
      }

      if (rawMessage.includes('unsupported token')) {
        throw new BadRequestException(
          'Campaign does not accept the provided donation token.',
        );
      }

      if (rawMessage.includes('amount must be > 0')) {
        throw new BadRequestException(
          'Donation amount must be greater than 0.',
        );
      }

      throw new InternalServerErrorException(
        'Failed to execute blockchain donation transfer.',
      );
    }
  }

  private getBlockchainErrorMessage(error: unknown): string {
    const err = error as any;
    const messageCandidates = [
      err?.shortMessage,
      err?.reason,
      err?.message,
      err?.info?.error?.message,
      err?.info?.error?.data?.reason,
      err?.error?.message,
      err?.error?.reason,
      err?.data?.message,
      err?.data?.reason,
    ];

    return messageCandidates
      .filter((value): value is string => typeof value === 'string')
      .join(' ')
      .toLowerCase();
  }

  async releaseCampaignFunds(campaignContractAddress: string): Promise<string> {
    try {
      if (!ethers.isAddress(campaignContractAddress)) {
        throw new BadRequestException('Invalid campaign contract address.');
      }

      const tokenAbi = HealTokenABI.abi ? HealTokenABI.abi : HealTokenABI;
      const healTokenContract = new ethers.Contract(
        this.healTokenAddress,
        tokenAbi as any,
        this.provider,
      );

      const campaignBalance = (await healTokenContract.balanceOf(
        campaignContractAddress,
      )) as bigint;

      if (campaignBalance <= 0n) {
        throw new BadRequestException(
          'Campaign has no token funds to release.',
        );
      }

      const campaignContract = new ethers.Contract(
        campaignContractAddress,
        PROJECT_ABI,
        this.wallet,
      );

      const tx = await campaignContract.withdrawToken(
        this.healTokenAddress,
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

  async cancelCampaignOnChain(
    campaignContractAddress: string,
  ): Promise<string> {
    try {
      if (!ethers.isAddress(campaignContractAddress)) {
        throw new BadRequestException('Invalid campaign contract address.');
      }

      const campaignContract = new ethers.Contract(
        campaignContractAddress,
        PROJECT_ABI,
        this.wallet,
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
