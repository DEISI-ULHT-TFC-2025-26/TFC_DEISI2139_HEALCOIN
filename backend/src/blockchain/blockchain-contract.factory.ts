import { Injectable } from '@nestjs/common';
import { Contract, ethers, JsonRpcProvider, Wallet } from 'ethers';
import { BlockchainConfigService } from './blockchain-config.service';
import { FACTORY_ABI, PROJECT_ABI, getHealTokenAbi } from './blockchain-contracts';

@Injectable()
export class BlockchainContractFactory {
  constructor(
    private readonly blockchainConfigService: BlockchainConfigService,
  ) {}

  getProvider(): JsonRpcProvider {
    return this.blockchainConfigService.getProvider();
  }

  getAdminWallet(): Wallet {
    return this.blockchainConfigService.getAdminWallet();
  }

  getHealTokenAddress(): string {
    return this.blockchainConfigService.getRequiredConfig('HEAL_TOKEN_ADDRESS');
  }

  getFactoryWriteContract(): Contract {
    const factoryAddress = this.blockchainConfigService.getRequiredConfig(
      'FACTORY_CONTRACT_ADDRESS',
    );

    return new ethers.Contract(
      factoryAddress,
      FACTORY_ABI,
      this.getAdminWallet(),
    );
  }

  getHealTokenReadContract(): Contract {
    return new ethers.Contract(
      this.getHealTokenAddress(),
      getHealTokenAbi(),
      this.getProvider(),
    );
  }

  getHealTokenWriteContract(signer: Wallet): Contract {
    return new ethers.Contract(this.getHealTokenAddress(), getHealTokenAbi(), signer);
  }

  getProjectWriteContract(projectAddress: string, signer: Wallet): Contract {
    if (!ethers.isAddress(projectAddress)) {
      throw new Error('Invalid campaign contract address.');
    }

    return new ethers.Contract(projectAddress, PROJECT_ABI, signer);
  }
}
