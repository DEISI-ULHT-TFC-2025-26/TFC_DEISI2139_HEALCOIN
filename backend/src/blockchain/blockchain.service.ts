import {
  Injectable,
  OnModuleInit,
  InternalServerErrorException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { ethers, Contract, JsonRpcProvider, Wallet } from 'ethers';
import { Repository } from 'typeorm';
import * as HealTokenABI from '../shared/abis/heal-token.abi.json';
import { GasSponsorshipLimit } from './entities/gas-sponsorship-limit.entity';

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
  private readonly logger = new Logger(BlockchainService.name);
  private provider!: JsonRpcProvider;
  private wallet!: Wallet;
  private factoryContract!: Contract;
  private healTokenAddress!: string;

  constructor(
    private configService: ConfigService,
    @InjectRepository(GasSponsorshipLimit)
    private readonly gasSponsorshipLimitRepository: Repository<GasSponsorshipLimit>,
  ) {}

  async onModuleInit() {
    const rpcUrl =
      this.configService.get<string>('BLOCKCHAIN_RPC_URL') ||
      'http://localhost:8545';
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

    this.logger.log(`Connected to Factory at: ${factoryAddress}`);
  }

  async createCampaignOnBlockchain(
    title: string,
    description: string,
    targetAmount: number,
  ): Promise<string> {
    try {
      this.logger.log(`Starting blockchain transaction for: ${title}`);

      const targetInWei = ethers.parseEther(targetAmount.toString());

      const tx = await this.factoryContract.createProject(
        title,
        description,
        targetInWei,
      );

      this.logger.debug(`Transaction sent: ${tx.hash}`);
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

      this.logger.log(`Smart Contract deployed at: ${newCampaignAddress}`);
      return newCampaignAddress;
    } catch (error) {
      this.logger.error('Blockchain Error', error);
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

      await this.ensureGasBalanceForDonation(signerWallet);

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

  private async ensureGasBalanceForDonation(signerWallet: Wallet): Promise<void> {
    const signerAddress = await signerWallet.getAddress();
    const nativeBalance = await this.provider.getBalance(signerAddress);
    const minRequiredWei = this.getGasMinRequiredWei();

    if (nativeBalance >= minRequiredWei) {
      return;
    }

    if (!this.isGasSponsorshipEnabled()) {
      throw new BadRequestException(
        'Insufficient native token balance for gas fees. Please top up the wallet with network native coin and retry.',
      );
    }

    const sponsorshipState = await this.getSponsorshipState(signerAddress);
    this.assertGasTopUpAllowed(sponsorshipState);

    const topUpWei = this.getGasTopUpAmountWei();
    await this.sendNativeTopUp(signerAddress, topUpWei);
    await this.registerGasTopUp(signerAddress, sponsorshipState);

    const balanceAfterTopUp = await this.provider.getBalance(signerAddress);
    if (balanceAfterTopUp < minRequiredWei) {
      throw new BadRequestException(
        'Gas sponsorship completed but wallet still has insufficient native balance for the donation transaction. Please top up and retry.',
      );
    }
  }

  private async sendNativeTopUp(to: string, amountWei: bigint): Promise<void> {
    if (!this.wallet) {
      throw new InternalServerErrorException(
        'Blockchain admin wallet is not initialized.',
      );
    }

    if (amountWei <= 0n) {
      throw new BadRequestException(
        'Gas sponsorship amount must be greater than 0.',
      );
    }

    const tx = await this.wallet.sendTransaction({ to, value: amountWei });
    await tx.wait();

    this.logger.log(`Sponsored gas to ${to}. Tx: ${tx.hash}`);
  }

  private assertGasTopUpAllowed(
    state: GasSponsorshipLimit | null,
  ): void {
    const now = Date.now();
    const cooldownMs = this.getGasTopUpCooldownMs();
    const maxPerDay = this.getGasTopUpMaxPerDay();
    const dayMs = 24 * 60 * 60 * 1000;
    const lastTopUpMs = state?.lastTopUpAt?.getTime();
    const windowStartMs = state?.windowStartAt?.getTime();
    const count = state?.topUpCount ?? 0;

    if (lastTopUpMs && now - lastTopUpMs < cooldownMs) {
      throw new BadRequestException(
        'Gas sponsorship is temporarily unavailable for this wallet due to cooldown. Please retry later or top up native balance manually.',
      );
    }

    if (windowStartMs && now - windowStartMs < dayMs && count >= maxPerDay) {
      throw new BadRequestException(
        'Gas sponsorship daily limit reached for this wallet. Please top up native balance manually.',
      );
    }
  }

  private async registerGasTopUp(
    address: string,
    currentState: GasSponsorshipLimit | null,
  ): Promise<void> {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const state = currentState ?? this.gasSponsorshipLimitRepository.create({
      walletAddress: address,
      topUpCount: 0,
      windowStartAt: null,
      lastTopUpAt: null,
    });

    const windowStartMs = state.windowStartAt?.getTime();

    if (!windowStartMs || now - windowStartMs >= dayMs) {
      state.topUpCount = 1;
      state.windowStartAt = new Date(now);
      state.lastTopUpAt = new Date(now);
      await this.gasSponsorshipLimitRepository.save(state);
      return;
    }

    state.topUpCount += 1;
    state.lastTopUpAt = new Date(now);
    await this.gasSponsorshipLimitRepository.save(state);
  }

  private async getSponsorshipState(
    address: string,
  ): Promise<GasSponsorshipLimit | null> {
    return this.gasSponsorshipLimitRepository.findOne({
      where: { walletAddress: address },
    });
  }

  private isGasSponsorshipEnabled(): boolean {
    return this.getBooleanConfig('ENABLE_GAS_SPONSORSHIP', false);
  }

  private getGasTopUpAmountWei(): bigint {
    return ethers.parseEther(this.getStringConfig('GAS_TOPUP_AMOUNT_POL', '0.02'));
  }

  private getGasMinRequiredWei(): bigint {
    return ethers.parseEther(this.getStringConfig('GAS_MIN_REQUIRED_POL', '0.005'));
  }

  private getGasTopUpCooldownMs(): number {
    const seconds = this.getNumberConfig('GAS_TOPUP_COOLDOWN_SECONDS', 600);
    return Math.max(0, seconds) * 1000;
  }

  private getGasTopUpMaxPerDay(): number {
    return Math.max(1, this.getNumberConfig('GAS_TOPUP_MAX_PER_DAY', 3));
  }

  private getStringConfig(key: string, fallback: string): string {
    const value = this.configService.get<string>(key);
    if (typeof value !== 'string' || value.trim().length === 0) {
      return fallback;
    }
    return value.trim();
  }

  private getNumberConfig(key: string, fallback: number): number {
    const value = this.configService.get<string>(key);
    if (value === undefined || value === null || String(value).trim() === '') {
      return fallback;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  private getBooleanConfig(key: string, fallback: boolean): boolean {
    const value = this.configService.get<string>(key);
    if (typeof value !== 'string') {
      return fallback;
    }

    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
      return true;
    }

    if (
      normalized === 'false' ||
      normalized === '0' ||
      normalized === 'no'
    ) {
      return false;
    }

    return fallback;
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
