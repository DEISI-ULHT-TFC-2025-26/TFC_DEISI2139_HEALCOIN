import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import * as HealTokenABI from '../shared/abis/heal-token.abi.json';

@Injectable()
export class BlockchainWriterService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainWriterService.name);
  private provider: ethers.JsonRpcProvider;
  private adminWallet: ethers.Wallet;
  private healTokenContract: ethers.Contract;

  constructor(private configService: ConfigService) {}

  /**
   * Initializes the connection using the Admin Private Key to allow writing/minting.
   */
  onModuleInit() {
    const rpcUrl = this.configService.get<string>('BLOCKCHAIN_RPC_URL');
    const tokenAddress = this.configService.get<string>('HEAL_TOKEN_ADDRESS');
    const adminPrivateKey = this.configService.get<string>('ADMIN_PRIVATE_KEY');

    if (!rpcUrl || !tokenAddress || !adminPrivateKey) {
      this.logger.error(
        'Missing required environment variables for Blockchain Writer.',
      );
      return;
    }

    try {
      this.provider = new ethers.JsonRpcProvider(rpcUrl);

      // The Admin Wallet is required to sign transactions
      this.adminWallet = new ethers.Wallet(adminPrivateKey, this.provider);

      const abi = HealTokenABI.abi ? HealTokenABI.abi : HealTokenABI;

      // Connect the contract instance to the Admin Wallet (Read-Write mode)
      this.healTokenContract = new ethers.Contract(
        tokenAddress,
        abi as any,
        this.adminWallet,
      );

      this.logger.log('Blockchain Writer initialized successfully.');
    } catch (error) {
      this.logger.error('Failed to initialize Blockchain Writer.', error);
    }
  }

  /**
   * Mints new HealCoins and sends them to the specified wallet.
   * @param toAddress - The destination wallet address
   * @param amountStr - The amount to mint (e.g., "50")
   * @returns The Transaction Hash (receipt) from the blockchain
   */
  async mintHealCoins(toAddress: string, amountStr: string): Promise<string> {
    try {
      this.logger.log(`Minting ${amountStr} HLC to ${toAddress}...`);

      // Convert normal numbers (e.g. 50) to Wei (18 decimals)
      const amountWei = ethers.parseUnits(amountStr, 18);

      // Call the mint function on the Smart Contract
      const tx = await this.healTokenContract.mint(toAddress, amountWei);

      // Wait for the transaction to be confirmed on the blockchain
      const receipt = await tx.wait();

      this.logger.log(`Mint successful! Hash: ${tx.hash}`);
      return tx.hash;
    } catch (error) {
      this.logger.error('Error minting tokens on the blockchain:', error);
      throw new InternalServerErrorException(
        'Failed to process blockchain transaction.',
      );
    }
  }
}
