import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ethers, Wallet } from 'ethers';
import { Repository } from 'typeorm';
import { BlockchainConfigService } from './blockchain-config.service';
import { BlockchainContractFactory } from './blockchain-contract.factory';
import { GasSponsorshipLimit } from './entities/gas-sponsorship-limit.entity';

@Injectable()
export class GasSponsorshipService {
  constructor(
    private readonly blockchainConfigService: BlockchainConfigService,
    private readonly blockchainContractFactory: BlockchainContractFactory,
    @InjectRepository(GasSponsorshipLimit)
    private readonly gasSponsorshipLimitRepository: Repository<GasSponsorshipLimit>,
  ) {}

  async ensureGasBalanceForDonation(signerWallet: Wallet): Promise<void> {
    const signerAddress = await signerWallet.getAddress();
    const provider = this.blockchainContractFactory.getProvider();
    const nativeBalance = await provider.getBalance(signerAddress);
    const minRequiredWei = this.getGasMinRequiredWei();

    if (nativeBalance >= minRequiredWei) {
      return;
    }

    if (!this.isGasSponsorshipEnabled()) {
      throw new BadRequestException(
        'Insufficient native token balance for gas fees. Please top up the wallet with network native coin and retry.',
      );
    }

    const topUpAmountWei = this.getGasTopUpAmountWei();
    const cooldownMs = this.getGasTopUpCooldownMs();
    const maxPerDay = this.getGasTopUpMaxPerDay();
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const state =
      (await this.getSponsorshipState(signerAddress)) ??
      this.gasSponsorshipLimitRepository.create({
        walletAddress: signerAddress,
        topUpCount: 0,
        windowStartAt: null,
        lastTopUpAt: null,
      });

    const lastTopUpMs = state.lastTopUpAt?.getTime();
    if (lastTopUpMs && now - lastTopUpMs < cooldownMs) {
      throw new BadRequestException(
        'Please wait before requesting another gas sponsorship top-up.',
      );
    }

    const windowStartMs = state.windowStartAt?.getTime();
    if (!windowStartMs || now - windowStartMs >= dayMs) {
      state.topUpCount = 0;
      state.windowStartAt = new Date(now);
    }

    if (state.topUpCount >= maxPerDay) {
      throw new BadRequestException(
        'Gas sponsorship limit reached for today. Please try again later.',
      );
    }

    const topUpTx = await this.blockchainContractFactory
      .getAdminWallet()
      .sendTransaction({
        to: signerAddress,
        value: topUpAmountWei,
      });
    await topUpTx.wait();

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
    return this.blockchainConfigService.getBooleanConfig(
      'ENABLE_GAS_SPONSORSHIP',
      false,
    );
  }

  private getGasTopUpAmountWei(): bigint {
    return ethers.parseEther(
      this.blockchainConfigService.getStringConfig(
        'GAS_TOPUP_AMOUNT_POL',
        '0.02',
      ),
    );
  }

  private getGasMinRequiredWei(): bigint {
    return ethers.parseEther(
      this.blockchainConfigService.getStringConfig(
        'GAS_MIN_REQUIRED_POL',
        '0.005',
      ),
    );
  }

  private getGasTopUpCooldownMs(): number {
    const seconds = this.blockchainConfigService.getNumberConfig(
      'GAS_TOPUP_COOLDOWN_SECONDS',
      600,
    );
    return Math.max(0, seconds) * 1000;
  }

  private getGasTopUpMaxPerDay(): number {
    return Math.max(
      1,
      this.blockchainConfigService.getNumberConfig('GAS_TOPUP_MAX_PER_DAY', 3),
    );
  }
}
