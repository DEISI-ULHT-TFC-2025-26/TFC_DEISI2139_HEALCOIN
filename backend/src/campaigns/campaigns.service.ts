import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Campaign } from './entities/campaign.entity';
import { Institution } from '../institutions/entities/institution.entity';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { BlockchainService } from '../blockchain/blockchain.service';
import { Donation } from '../donations/entities/donation.entity';
import { CampaignStatus } from './enums/campaign-status.enum';
import { ValidationStrategyFactory } from './strategies/validation-strategy.factory';
import { EligibilityResult } from './strategies/domain/eligibility-result';
import { LockService } from './lock.service';

@Injectable()
export class CampaignsService {
  constructor(
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
    @InjectRepository(Institution)
    private institutionRepository: Repository<Institution>,
    @InjectRepository(Donation)
    private donationRepository: Repository<Donation>,
    private blockchainService: BlockchainService,
    private validationStrategyFactory: ValidationStrategyFactory,
    private lockService: LockService,
  ) {}

  async create(dto: CreateCampaignDto) {
    const institution = await this.institutionRepository.findOne({
      where: { id: dto.institutionId },
    });

    if (!institution) {
      throw new NotFoundException('Institution not found');
    }

    if (!institution.walletAddress) {
      throw new NotFoundException('Institution has no wallet address');
    }

    let contractAddress: string;

    try {
      contractAddress = await this.blockchainService.createCampaignOnBlockchain(
        dto.title,
        dto.description || '',
        dto.targetAmount,
      );
    } catch (error) {
      throw new InternalServerErrorException(
        'Blockchain deployment failed: ' + error.message,
      );
    }

    const campaign = this.campaignRepository.create({
      title: dto.title,
      description: dto.description,
      targetAmount: dto.targetAmount,
      contractAddress: contractAddress,
      status: CampaignStatus.ACTIVE,
      validationType: dto.validationType,
      validationMetadata: dto.validationMetadata ?? null,
      institution: institution,
    });

    return this.campaignRepository.save(campaign);
  }

  async findAll(
    options: { limit: number; search: string; sort: 'ASC' | 'DESC' } = {
      limit: 10,
      search: '',
      sort: 'DESC',
    },
  ) {
    const { limit, search, sort } = options;

    const qb = this.campaignRepository
      .createQueryBuilder('campaign')
      .leftJoinAndSelect('campaign.institution', 'institution')
      .orderBy('campaign.createdAt', sort)
      .take(limit);

    if (search && search.trim().length > 0) {
      const term = `%${search.trim()}%`;
      qb.where(
        'LOWER(campaign.title) LIKE LOWER(:term) OR LOWER(institution.name) LIKE LOWER(:term)',
        { term },
      );
    }

    const campaigns = await qb.getMany();

    if (!campaigns.length) {
      return campaigns;
    }

    const campaignIds = campaigns.map((campaign) => campaign.id);

    const totals = await this.donationRepository
      .createQueryBuilder('donation')
      .select('donation.campaign_id', 'campaignId')
      .addSelect('COALESCE(SUM(donation.amount_token), 0)', 'raisedAmount')
      .where('donation.status = :status', { status: 'CONFIRMED' })
      .andWhere('donation.campaign_id IN (:...campaignIds)', { campaignIds })
      .groupBy('donation.campaign_id')
      .getRawMany<{ campaignId: string; raisedAmount: string }>();

    const raisedAmountByCampaign = new Map<string, number>(
      totals.map((row) => [row.campaignId, Number(row.raisedAmount)]),
    );

    return campaigns.map((campaign) => ({
      ...campaign,
      ...this.buildFundraisingMetrics(
        campaign,
        raisedAmountByCampaign.get(campaign.id) ?? 0,
      ),
    }));
  }

  async evaluateSettlementEligibility(campaignId: string): Promise<EligibilityResult> {
    const campaign = await this.campaignRepository.findOne({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const raisedAmount = await this.getConfirmedRaisedAmount(campaign.id);
    const strategy = this.validationStrategyFactory.getStrategy(
      campaign.validationType,
    );

    return strategy.evaluateEligibility({
      ...campaign,
      raisedAmount,
    });
  }

  async executeSettlement(campaignId: string) {
    const lockConnection = await this.lockService.tryAcquireLock(campaignId);

    if (!lockConnection) {
      throw new ConflictException(
        'Operacao ja em curso para esta campanha. Tente novamente mais tarde.',
      );
    }

    try {
      const campaign = await this.campaignRepository.findOne({
        where: { id: campaignId },
      });

      if (!campaign) {
        throw new NotFoundException('Campaign not found');
      }

      const eligibility = await this.evaluateSettlementEligibility(campaignId);

      if (!eligibility.readyToExecute) {
        throw new BadRequestException(
          `Campanha nao elegivel para liquidacao: ${eligibility.reason}`,
        );
      }

      const lockResult = await this.campaignRepository.update(
        {
          id: campaignId,
          status: In([
            CampaignStatus.ACTIVE,
            CampaignStatus.PENDING_VALIDATION,
          ]),
        },
        {
          status: CampaignStatus.PROCESSING_RELEASE,
        },
      );

      if (!lockResult.affected) {
        throw new BadRequestException(
          'Campaign settlement is already processing or finalized.',
        );
      }

      const releaseTxHash = await this.blockchainService.releaseCampaignFunds(
        campaign.contractAddress,
      );

      await this.campaignRepository.update(
        {
          id: campaignId,
          status: CampaignStatus.PROCESSING_RELEASE,
        },
        {
          status: CampaignStatus.COMPLETED,
          releaseTxHash,
        },
      );

      const updatedCampaign = await this.campaignRepository.findOne({
        where: { id: campaignId },
      });

      if (!updatedCampaign) {
        throw new NotFoundException('Campaign not found');
      }

      return updatedCampaign;
    } finally {
      await this.lockService.releaseLock(lockConnection, campaignId);
    }
  }

  async cancelCampaign(campaignId: string) {
    const lockConnection = await this.lockService.tryAcquireLock(campaignId);

    if (!lockConnection) {
      throw new ConflictException(
        'Operacao ja em curso para esta campanha. Tente novamente mais tarde.',
      );
    }

    try {
      const campaign = await this.campaignRepository.findOne({
        where: { id: campaignId },
      });

      if (!campaign) {
        throw new NotFoundException('Campaign not found');
      }

      const cancellableStatuses = [
        CampaignStatus.ACTIVE,
        CampaignStatus.PENDING_VALIDATION,
      ];

      if (!cancellableStatuses.includes(campaign.status)) {
        throw new BadRequestException(
          `Campaign cannot be cancelled from status ${campaign.status}.`,
        );
      }

      const refundTxHash = await this.blockchainService.cancelCampaignOnChain(
        campaign.contractAddress,
      );

      const updateResult = await this.campaignRepository.update(
        {
          id: campaignId,
          status: In(cancellableStatuses),
        },
        {
          status: CampaignStatus.CANCELLED,
          refundTxHash,
        },
      );

      if (!updateResult.affected) {
        throw new BadRequestException(
          'Campaign cancellation was already finalized.',
        );
      }

      const updatedCampaign = await this.campaignRepository.findOne({
        where: { id: campaignId },
      });

      if (!updatedCampaign) {
        throw new NotFoundException('Campaign not found');
      }

      return updatedCampaign;
    } finally {
      await this.lockService.releaseLock(lockConnection, campaignId);
    }
  }

  private async getConfirmedRaisedAmount(campaignId: string): Promise<number> {
    const result = await this.donationRepository
      .createQueryBuilder('donation')
      .select('COALESCE(SUM(donation.amount_token), 0)', 'raisedAmount')
      .where('donation.status = :status', { status: 'CONFIRMED' })
      .andWhere('donation.campaign_id = :campaignId', { campaignId })
      .getRawOne<{ raisedAmount: string }>();

    return Number(result?.raisedAmount ?? 0);
  }

  private buildFundraisingMetrics(campaign: Campaign, raisedAmount: number) {
    const targetAmount = Number(campaign.targetAmount ?? 0);
    const hasValidTarget = Number.isFinite(targetAmount) && targetAmount > 0;

    if (!hasValidTarget) {
      return {
        raisedAmount,
        remainingAmount: null,
        exceededAmount: 0,
        progressPercent: null,
      };
    }

    const remainingAmount = Math.max(targetAmount - raisedAmount, 0);
    const exceededAmount = Math.max(raisedAmount - targetAmount, 0);
    const progressPercent = Number(
      ((raisedAmount / targetAmount) * 100).toFixed(2),
    );

    return {
      raisedAmount,
      remainingAmount,
      exceededAmount,
      progressPercent,
    };
  }
}
