import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ethers } from 'ethers';
import * as HealTokenABI from '../shared/abis/heal-token.abi.json';
import { BlockchainConfigService } from '../blockchain/blockchain-config.service';

@Injectable()
export class BlockchainWriterService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainWriterService.name);
  private healTokenContract: ethers.Contract;

  constructor(private readonly blockchainConfigService: BlockchainConfigService) {}

  /**
   * Initializes the connection using the Admin Private Key to allow writing/minting.
   */
  onModuleInit() {
    const tokenAddress = this.blockchainConfigService.getRequiredConfig(
      'HEAL_TOKEN_ADDRESS',
    );

    const abi = HealTokenABI.abi ? HealTokenABI.abi : HealTokenABI;

    // Connect the contract instance to the shared Admin Wallet (Read-Write mode)
    this.healTokenContract = new ethers.Contract(
      tokenAddress,
      abi as any,
      this.blockchainConfigService.getAdminWallet(),
    );

    this.logger.log('Blockchain Writer initialized successfully.');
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
