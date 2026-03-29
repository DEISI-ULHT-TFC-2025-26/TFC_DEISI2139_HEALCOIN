import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Donation } from './entities/donation.entity';
import { Donor } from '../donors/entities/donor.entity';
import { Campaign } from '../campaigns/entities/campaign.entity';
import { CampaignStatus } from '../campaigns/enums/campaign-status.enum';
import { CreateDonationDto } from './dto/create-donation.dto';
import { WalletsService } from '../wallets/wallets.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { BlockchainScannerService } from '../blockchain-scanner/blockchain-scanner.service';
import { LockService } from '../campaigns/lock.service';
import { ListDonationResponseDto } from './dto/list-donations-response.dto';
import { PaginatedDonationResponseDto } from './dto/paginated-donation-response.dto';

@Injectable()
export class DonationsService {
  constructor(
    @InjectRepository(Donation)
    private donationRepository: Repository<Donation>,
    @InjectRepository(Donor)
    private donorRepository: Repository<Donor>,
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
    private readonly walletsService: WalletsService,
    private readonly blockchainService: BlockchainService,
    private readonly scannerService: BlockchainScannerService,
    private readonly lockService: LockService,
  ) {}

  async create(donorId: string, dto: CreateDonationDto) {
    const lockKey = `tx_user_${donorId}`;
    const lockConnection = await this.lockService.tryAcquireLock(lockKey);

    if (!lockConnection) {
      throw new ConflictException(
        'Ja existe uma transacao em curso para a sua carteira.',
      );
    }

    try {
      const donationAmount = Number(dto.amount);
      if (!Number.isFinite(donationAmount) || donationAmount <= 0) {
        throw new BadRequestException(
          'Donation amount must be greater than 0.',
        );
      }

      const donor = await this.donorRepository.findOne({
        where: { id: donorId },
        relations: ['wallet'],
      });

      if (!donor) {
        throw new NotFoundException('Authenticated donor not found.');
      }

      if (!donor.wallet) {
        throw new BadRequestException('Donor does not have an active wallet.');
      }

      const campaign = await this.campaignRepository.findOne({
        where: { id: dto.campaignId },
      });

      if (!campaign) {
        throw new NotFoundException('Campaign not found with the provided ID.');
      }

      const nonDonatableStatuses = [
        CampaignStatus.CANCELLED,
        CampaignStatus.COMPLETED,
        CampaignStatus.PROCESSING_RELEASE,
      ];

      if (nonDonatableStatuses.includes(campaign.status)) {
        throw new ConflictException(
          `Campaign is ${campaign.status} and cannot receive donations.`,
        );
      }

      const decryptedWallet = await this.walletsService.getDecryptedWallet(
        donor.wallet.id,
      );

      const donorBalance = Number(
        await this.scannerService.getBalance(donor.wallet.address),
      );

      if (!Number.isFinite(donorBalance)) {
        throw new BadRequestException(
          'Unable to validate donor wallet balance.',
        );
      }

      if (donationAmount > donorBalance) {
        throw new BadRequestException(
          `Insufficient token balance. Requested ${donationAmount}, available ${donorBalance}.`,
        );
      }

      const txHash = await this.blockchainService.donateHealCoins(
        decryptedWallet.privateKey,
        campaign.contractAddress,
        donationAmount,
      );

      const donation = this.donationRepository.create({
        amountFiat: donationAmount,
        amountToken: donationAmount,
        currency: 'HLC',
        donorNif: donor.fiscalId,
        txHash,
        status: 'CONFIRMED',
        donationDate: new Date(),
        donor,
        campaign,
      });

      const savedDonation = await this.donationRepository.save(donation);

      return {
        id: savedDonation.id,
        amountFiat: savedDonation.amountFiat,
        amountToken: savedDonation.amountToken,
        currency: savedDonation.currency,
        donorNif: savedDonation.donorNif,
        txHash: savedDonation.txHash,
        status: savedDonation.status,
        donationDate: savedDonation.donationDate,
        donor: {
          id: donor.id,
          email: donor.email,
          firstName: donor.firstName,
          lastName: donor.lastName,
          fiscalId: donor.fiscalId,
        },
        campaign: {
          id: campaign.id,
          title: campaign.title,
          description: campaign.description,
          contractAddress: campaign.contractAddress,
          targetAmount: campaign.targetAmount,
          status: campaign.status,
        },
      };
    } finally {
      await this.lockService.releaseLock(lockConnection, lockKey);
    }
  }

  // Método do ADMIN corrigido e otimizado
  async findAll(limit?: number): Promise<ListDonationResponseDto[]> {
    const query = this.donationRepository
      .createQueryBuilder('donation')
      .leftJoinAndSelect('donation.donor', 'donor')
      .leftJoinAndSelect('donation.campaign', 'campaign')
      .leftJoinAndSelect('campaign.institution', 'institution')
      .orderBy('donation.donationDate', 'DESC');

    if (limit && limit > 0) {
      query.take(limit);
    }

    const donations = await query.getMany();
    return donations.map((d) => this.mapToResponseDto(d));
  }

  // Método do DOADOR corrigido (Erro 500 resolvido)
  async findMyDonations(
    donorId: string,
    limit?: number,
  ): Promise<ListDonationResponseDto[]> {
    const query = this.donationRepository
      .createQueryBuilder('donation')
      .leftJoinAndSelect('donation.campaign', 'campaign')
      .leftJoinAndSelect('campaign.institution', 'institution')
      // Adicionamos o JOIN explícito do doador para o TypeORM entender a relação
      .leftJoin('donation.donor', 'donor')
      // Filtramos usando o alias da tabela unida ('donor.id') em vez da coluna não reconhecida
      .where('donor.id = :donorId', { donorId })
      .orderBy('donation.donationDate', 'DESC');

    if (limit && limit > 0) {
      query.take(limit);
    }

    const donations = await query.getMany();
    return donations.map((d) => this.mapToResponseDto(d));
  }

  async findMyDonationsPaginated(
    donorId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<PaginatedDonationResponseDto> {
    const skip = (page - 1) * limit;

    const [donations, total] = await this.donationRepository
      .createQueryBuilder('donation')
      .leftJoinAndSelect('donation.campaign', 'campaign')
      .leftJoinAndSelect('campaign.institution', 'institution')
      .leftJoin('donation.donor', 'donor')
      .where('donor.id = :donorId', { donorId })
      .orderBy('donation.donationDate', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data: donations.map((d) => this.mapToPaginatedResponseDto(d)),
      total,
      page,
      limit,
      lastPage: Math.ceil(total / limit),
    };
  }

  // Mapeamento seguro (Erro do toISOString() resolvido)
  private mapToResponseDto(donation: Donation): ListDonationResponseDto {
    return {
      id: donation.id,
      amount: Number(donation.amountToken),
      // new Date() previne falhas caso a DB devolva uma string em vez de um objeto Date
      createdAt: new Date(donation.donationDate).toISOString(),
      txHash: donation.txHash,
      institutionName: donation.campaign?.institution?.name,
    };
  }

  private mapToPaginatedResponseDto(donation: Donation): any {
    return {
      ...this.mapToResponseDto(donation),
      status: donation.status,
    };
  }
}
