import {
  Injectable,
  OnModuleInit,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers, Contract, JsonRpcProvider, Wallet } from 'ethers';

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

@Injectable()
export class BlockchainService implements OnModuleInit {
  private provider: JsonRpcProvider;
  private wallet: Wallet;
  private factoryContract: Contract;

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
}
