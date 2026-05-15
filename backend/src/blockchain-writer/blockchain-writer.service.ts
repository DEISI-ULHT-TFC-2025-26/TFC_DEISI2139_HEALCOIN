import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ethers } from 'ethers';
import { BlockchainContractFactory } from '../blockchain/blockchain-contract.factory';

@Injectable()
export class BlockchainWriterService {
  private readonly logger = new Logger(BlockchainWriterService.name);

  constructor(
    private readonly blockchainContractFactory: BlockchainContractFactory,
  ) {}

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
      const healTokenContract = this.blockchainContractFactory.getHealTokenWriteContract(
        this.blockchainContractFactory.getAdminWallet(),
      );

      // Call the mint function on the Smart Contract
      const tx = await healTokenContract.mint(toAddress, amountWei);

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
