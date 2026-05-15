import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';

@Injectable()
export class BlockchainConfigService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainConfigService.name);
  private provider!: ethers.JsonRpcProvider;
  private adminWallet!: ethers.Wallet;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const rpcUrl = this.configService.get<string>('BLOCKCHAIN_RPC_URL');
    const adminPrivateKey = this.configService.get<string>('ADMIN_PRIVATE_KEY');

    if (!rpcUrl) {
      throw new Error('BLOCKCHAIN_RPC_URL is missing in env');
    }

    if (!adminPrivateKey) {
      throw new Error('ADMIN_PRIVATE_KEY is missing in env');
    }

    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.adminWallet = new ethers.Wallet(adminPrivateKey, this.provider);

    this.logger.log('Blockchain provider and admin wallet initialized.');
  }

  getProvider(): ethers.JsonRpcProvider {
    return this.provider;
  }

  getAdminWallet(): ethers.Wallet {
    return this.adminWallet;
  }

  getRequiredConfig(key: string): string {
    const value = this.configService.get<string>(key);
    if (!value) {
      throw new Error(`${key} is missing in env`);
    }

    return value;
  }
}
