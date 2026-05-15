import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import { BlockchainContractFactory } from '../blockchain/blockchain-contract.factory';

@Injectable()
export class BlockchainScannerService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainScannerService.name);
  private provider!: ethers.JsonRpcProvider;
  private healTokenContract!: ethers.Contract;

  constructor(
    private readonly configService: ConfigService,
    private readonly blockchainContractFactory: BlockchainContractFactory,
  ) {}

  /**
   * Lifecycle hook that runs once when the NestJS application starts.
   * Sets up the connection to the blockchain and initializes the read-only contract.
   */
  onModuleInit() {
    const tokenAddress = this.configService.get<string>('HEAL_TOKEN_ADDRESS');

    if (!tokenAddress) {
      this.logger.error(
        'Missing HEAL_TOKEN_ADDRESS in environment variables.',
      );
      return;
    }

    try {
      this.provider = this.blockchainContractFactory.getProvider();
      this.healTokenContract =
        this.blockchainContractFactory.getHealTokenReadContract();

      this.logger.log(
        `Blockchain Scanner successfully connected to token at: ${tokenAddress}`,
      );
    } catch (error) {
      this.logger.error('Failed to initialize Blockchain connection.', error);
    }
  }

  /**
   * Retrieves the formatted token balance for a specific wallet address.
   * * @param walletAddress - The blockchain address of the user's wallet
   * @returns A promise that resolves to the formatted balance as a string
   */
  async getBalance(walletAddress: string): Promise<string> {
    try {
      // Call the 'balanceOf' function defined in the ERC20 Smart Contract
      const balanceWei = await this.healTokenContract.balanceOf(walletAddress);

      // Convert the balance from Wei (18 decimal places) to a human-readable format
      const formattedBalance = ethers.formatUnits(balanceWei, 18);

      return formattedBalance;
    } catch (error) {
      this.logger.error(
        `Failed to fetch balance for address: ${walletAddress}`,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to read balance from the blockchain.',
      );
    }
  }

  async getNativeBalance(walletAddress: string): Promise<string> {
    try {
      const nativeBalanceWei = await this.provider.getBalance(walletAddress);
      return ethers.formatEther(nativeBalanceWei);
    } catch (error) {
      this.logger.error(
        `Failed to fetch native balance for address: ${walletAddress}`,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to read native network balance from the blockchain.',
      );
    }
  }

  getNativeSymbol(): string {
    return this.configService.get<string>('NATIVE_TOKEN_SYMBOL') || 'ETH';
  }
}
