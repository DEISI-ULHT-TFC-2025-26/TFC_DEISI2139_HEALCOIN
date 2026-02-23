import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deposit } from './entities/deposit.entity';
import { BlockchainWriterService } from '../blockchain-writer/blockchain-writer.service';
import { DonorsService } from '../donors/donors.service';

@Injectable()
export class DepositsService {
  constructor(
    @InjectRepository(Deposit)
    private readonly depositRepository: Repository<Deposit>,
    private readonly blockchainWriterService: BlockchainWriterService,
    private readonly donorsService: DonorsService,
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
    // 1. Find the deposit request
    const deposit = await this.depositRepository.findOneBy({ id: depositId });

    if (!deposit) throw new NotFoundException('Deposit request not found.');
    if (deposit.status !== 'PENDING') {
      throw new BadRequestException(
        `This deposit is already: ${deposit.status}`,
      );
    }

    try {
      // 2. Print the money on the blockchain
      const txHash = await this.blockchainWriterService.mintHealCoins(
        deposit.walletAddress,
        deposit.tokenAmount.toString(),
      );

      // 3. Update the DB record with the blockchain receipt and new status
      deposit.transactionHash = txHash;
      deposit.status = 'COMPLETED';

      return await this.depositRepository.save(deposit);
    } catch (error) {
      throw new InternalServerErrorException(
        'Failed to mint tokens on the Blockchain.',
      );
    }
  }

  /**
   * Returns all pending deposits for the Admin dashboard.
   */
  async findAllPending(): Promise<Deposit[]> {
    return this.depositRepository.find({ where: { status: 'PENDING' } });
  }
}
