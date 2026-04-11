import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deposit } from './entities/deposit.entity';
import { BlockchainWriterService } from '../blockchain-writer/blockchain-writer.service';
import { DonorsService } from '../donors/donors.service';
import { LockService } from '../campaigns/lock.service';

@Injectable()
export class DepositsService {
  constructor(
    @InjectRepository(Deposit)
    private readonly depositRepository: Repository<Deposit>,
    private readonly blockchainWriterService: BlockchainWriterService,
    private readonly donorsService: DonorsService,
    private readonly lockService: LockService,
  ) {}

  /**
   * STEP 1: Donor requests a top-up. Status is PENDING.
   * No blockchain interaction yet. Purely database logic.
   */
  async requestTopUp(donorId: string, fiatAmount: number): Promise<Deposit> {
    // 1. Fetch the donor's wallet address
    const wallet = await this.donorsService.getWalletByDonorId(donorId);

    // 2. Conversion Rule: 1 EUR = 1 HLC
    const tokenAmount = fiatAmount * 1;

    // 3. Create the pending deposit record in the database
    const deposit = this.depositRepository.create({
      donorId,
      walletAddress: wallet.address,
      fiatAmount,
      tokenAmount,
      status: 'PENDING',
    });

    // 4. Save and return the record
    return await this.depositRepository.save(deposit);
  }

  /**
   * STEP 2: Admin approves the top-up.
   * Blockchain mints the tokens and updates the receipt.
   */
  async approveTopUp(depositId: string): Promise<Deposit> {
    // Fetch once to resolve who the mint target is for lock key granularity
    const initialDeposit = await this.depositRepository.findOneBy({
      id: depositId,
    });

    if (!initialDeposit) {
      throw new NotFoundException('Deposit request not found.');
    }

    const targetUserId = initialDeposit.donorId;
    const lockKey = `mint_user_${targetUserId}`;
    const lockConnection = await this.lockService.tryAcquireLock(lockKey);

    if (!lockConnection) {
      throw new ConflictException(
        'Ja existe uma transacao em curso para esta carteira.',
      );
    }

    try {
      // Re-read inside the critical section to guarantee fresh status validation
      const deposit = await this.depositRepository.findOneBy({ id: depositId });

      if (!deposit) {
        throw new NotFoundException('Deposit request not found.');
      }

      if (deposit.status !== 'PENDING') {
        throw new BadRequestException(
          `This deposit is already: ${deposit.status}`,
        );
      }

      const txHash = await this.blockchainWriterService.mintHealCoins(
        deposit.walletAddress,
        deposit.tokenAmount.toString(),
      );

      deposit.transactionHash = txHash;
      deposit.status = 'COMPLETED';

      return await this.depositRepository.save(deposit);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to mint tokens on the Blockchain.',
      );
    } finally {
      await this.lockService.releaseLock(lockConnection, lockKey);
    }
  }

  /**
   * Admin rejects a top-up.
   */
  async rejectTopUp(depositId: string): Promise<Deposit> {
    const deposit = await this.depositRepository.findOneBy({ id: depositId });

    if (!deposit) {
      throw new NotFoundException('Deposit request not found.');
    }

    if (deposit.status !== 'PENDING') {
      throw new BadRequestException(
        `This deposit is already: ${deposit.status}`,
      );
    }

    deposit.status = 'REJECTED';
    return await this.depositRepository.save(deposit);
  }

  /**
   * Returns all pending deposits for the Admin dashboard.
   */
  async findAllPending(): Promise<Deposit[]> {
    return this.depositRepository.find({ where: { status: 'PENDING' } });
  }

  /**
   * Returns the total count of pending deposits.
   */
  async countPendingDeposits(): Promise<number> {
    return this.depositRepository.count({ where: { status: 'PENDING' } });
  }

  /**
   * Returns deposits for a specific donor, ordered by most recent first.
   */
  async getDonorDeposits(donorId: string, limit?: number): Promise<Deposit[]> {
    const query = this.depositRepository
      .createQueryBuilder('deposit')
      .where('deposit.donorId = :donorId', { donorId })
      .orderBy('deposit.createdAt', 'DESC');

    if (limit && limit > 0) {
      query.take(limit);
    }

    return query.getMany();
  }
}
