import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, QueryFailedError, Repository } from 'typeorm';
import { Campaign } from './entities/campaign.entity';
import { Institution } from '../institutions/entities/institution.entity';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { BlockchainService } from '../blockchain/blockchain.service';
import { Donation } from '../donations/entities/donation.entity';
import { CampaignStatus } from './enums/campaign-status.enum';
import { ValidationStrategyFactory } from './strategies/validation-strategy.factory';
import { EligibilityResult } from './strategies/domain/eligibility-result';
import { LockService } from './lock.service';
import { CampaignModelType } from './enums/campaign-model-type.enum';
import { SubmitCampaignDocsDto } from './dto/submit-campaign-docs.dto';
import { ReviewCampaignDto } from './dto/review-campaign.dto';
import { CampaignDocument } from './entities/campaign-document.entity';
import { CampaignReview } from './entities/campaign-review.entity';
import { CampaignOnchainAudit } from './entities/campaign-onchain-audit.entity';
import { CampaignOnchainEventType } from './enums/campaign-onchain-event-type.enum';
import { CampaignReviewDecision } from './enums/campaign-review-decision.enum';
import { Role } from '../auth/roles.enum';
import { UpdateCampaignDetailsDto } from './dto/update-campaign-details.dto';

@Injectable()
export class CampaignsService {
  constructor(
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
    @InjectRepository(Institution)
    private institutionRepository: Repository<Institution>,
    @InjectRepository(Donation)
    private donationRepository: Repository<Donation>,
    @InjectRepository(CampaignDocument)
    private campaignDocumentRepository: Repository<CampaignDocument>,
    @InjectRepository(CampaignReview)
    private campaignReviewRepository: Repository<CampaignReview>,
    @InjectRepository(CampaignOnchainAudit)
    private campaignOnchainAuditRepository: Repository<CampaignOnchainAudit>,
    private blockchainService: BlockchainService,
    private validationStrategyFactory: ValidationStrategyFactory,
    private lockService: LockService,
  ) { }

  async create(dto: CreateCampaignDto, institutionId: string) {
    const normalizedTitle = dto.title.trim();

    const institution = await this.institutionRepository.findOne({
      where: { id: institutionId },
    });

    if (!institution) {
      throw new NotFoundException('Institution not found');
    }

    if (!institution.walletAddress) {
      throw new NotFoundException('Institution has no wallet address');
    }

    const existingCampaign = await this.campaignRepository.findOne({
      where: {
        title: normalizedTitle,
        institution: { id: institution.id },
      },
    });

    if (existingCampaign) {
      throw new ConflictException(
        'Campaign title already exists for this institution',
      );
    }

    let contractAddress: string;

    try {
      contractAddress = await this.blockchainService.createCampaignOnBlockchain(
        normalizedTitle,
        dto.description || '',
        dto.targetAmount,
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(
        'Blockchain deployment failed: ' + errorMessage,
      );
    }

    const campaign = this.campaignRepository.create({
      title: normalizedTitle,
      description: dto.description,
      targetAmount: dto.targetAmount,
      contractAddress: contractAddress,
      category: dto.category,
      status: CampaignStatus.ACTIVE,
      validationType: dto.validationType,
      validationMetadata: dto.validationMetadata ?? undefined,
      modelType: dto.modelType ?? CampaignModelType.ALL_OR_NOTHING,
      minClinicalAmount: dto.minClinicalAmount ?? undefined,
      // Optional detail fields
      longDescription: dto.longDescription ?? undefined,
      photoUrl: dto.photoUrl ?? undefined,
      externalLinks: dto.externalLinks ?? undefined,
      expectedImpact: dto.expectedImpact ?? undefined,
      deadline: dto.deadline ? new Date(dto.deadline) : undefined,
      institution: institution,
    });

    try {
      return await this.campaignRepository.save(campaign);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException(
          'Campaign title already exists for this institution',
        );
      }

      throw error;
    }
  }

  async countActiveCampaigns(): Promise<number> {
    return this.campaignRepository.count({
      where: { status: CampaignStatus.ACTIVE },
    });
  }

  async findById(campaignId: string) {
    const campaign = await this.campaignRepository.findOne({
      where: { id: campaignId },
      relations: ['institution'],
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const raisedAmount = await this.getConfirmedRaisedAmount(campaign.id);

    return {
      ...campaign,
      ...this.buildFundraisingMetrics(campaign, raisedAmount),
    };
  }

  /**
   * Updates only non‑essential (off‑chain) campaign details.
   * Essential fields (title, description, category, targetAmount,
   * validationType, modelType) are stored on‑chain and cannot be modified.
   */
  async updateCampaignDetails(
    campaignId: string,
    dto: UpdateCampaignDetailsDto,
    institutionId: string,
  ) {
    const campaign = await this.campaignRepository.findOne({
      where: { id: campaignId },
      relations: ['institution'],
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    if (campaign.institution?.id !== institutionId) {
      throw new ConflictException(
        'Só a instituição responsável pode editar os detalhes desta campanha.',
      );
    }

    const update: Record<string, unknown> = {};
    if (dto.longDescription !== undefined) update['longDescription'] = dto.longDescription;
    if (dto.photoUrl !== undefined) update['photoUrl'] = dto.photoUrl;
    if (dto.externalLinks !== undefined) update['externalLinks'] = dto.externalLinks;
    if (dto.expectedImpact !== undefined) update['expectedImpact'] = dto.expectedImpact;
    if (dto.deadline !== undefined) update['deadline'] = new Date(dto.deadline);

    await this.campaignRepository.update({ id: campaignId }, update);

    return this.findById(campaignId);
  }

  private isUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError = error as QueryFailedError & {
      driverError?: { code?: string };
    };

    return driverError.driverError?.code === '23505';
  }

  async findAll(
    options: { limit: number; search: string; sort: 'ASC' | 'DESC'; category?: string } = {
      limit: 10,
      search: '',
      sort: 'DESC',
    },
  ) {
    const { limit, search, sort, category } = options;

    const qb = this.campaignRepository
      .createQueryBuilder('campaign')
      .leftJoinAndSelect('campaign.institution', 'institution')
      .orderBy('campaign.createdAt', sort)
      .take(limit)
      .where('campaign.status = :status', { status: CampaignStatus.ACTIVE });

    if (search && search.trim().length > 0) {
      const term = `%${search.trim()}%`;
      qb.andWhere(
        '(LOWER(campaign.title) LIKE LOWER(:term) OR LOWER(institution.name) LIKE LOWER(:term))',
        { term },
      );
    }

    if (category && category !== 'ALL') {
      qb.andWhere('campaign.category = :category', { category });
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

  async findPaginated(
    options: { page: number; limit: number; search: string; sort: 'ASC' | 'DESC'; category?: string } = {
      page: 1,
      limit: 10,
      search: '',
      sort: 'DESC',
    },
  ) {
    const { page, limit, search, sort, category } = options;
    const skip = (page - 1) * limit;

    const qb = this.campaignRepository
      .createQueryBuilder('campaign')
      .leftJoinAndSelect('campaign.institution', 'institution')
      .orderBy('campaign.createdAt', sort)
      .skip(skip)
      .take(limit)
      .where('campaign.status = :status', { status: CampaignStatus.ACTIVE });

    if (search && search.trim().length > 0) {
      const term = `%${search.trim()}%`;
      qb.andWhere(
        '(LOWER(campaign.title) LIKE LOWER(:term) OR LOWER(institution.name) LIKE LOWER(:term))',
        { term },
      );
    }

    if (category && category !== 'ALL') {
      qb.andWhere('campaign.category = :category', { category });
    }

    const [campaigns, total] = await qb.getManyAndCount();

    if (!campaigns.length) {
      return { data: [], total, page, limit };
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

    const data = campaigns.map((campaign) => ({
      ...campaign,
      ...this.buildFundraisingMetrics(
        campaign,
        raisedAmountByCampaign.get(campaign.id) ?? 0,
      ),
    }));

    return { data, total, page, limit };
  }

  async findMyCampaignsPaginated(
    institutionId: string,
    options: {
      page: number;
      limit: number;
      status?: string;
      sortField: 'createdAt' | 'raisedAmount';
      sortOrder: 'ASC' | 'DESC';
    },
  ) {
    const { page, limit, status, sortField, sortOrder } = options;
    const skip = (page - 1) * limit;

    const qb = this.campaignRepository
      .createQueryBuilder('campaign')
      .leftJoinAndSelect('campaign.institution', 'institution')
      .where('institution.id = :institutionId', { institutionId });

    if (status && status !== 'ALL') {
      qb.andWhere('campaign.status = :status', { status });
    }

    if (sortField === 'createdAt') {
      qb.orderBy('campaign.createdAt', sortOrder);
    } else if (sortField === 'raisedAmount') {
      // Use a subquery to sort by the sum of confirmed donations
      qb.addSelect(
        (subQuery) => {
          return subQuery
            .select('COALESCE(SUM(d.amount_token), 0)', 'total')
            .from(Donation, 'd')
            .where('d.campaign_id = campaign.id')
            .andWhere('d.status = :dStatus', { dStatus: 'CONFIRMED' });
        },
        'raisedAmountSort',
      );
      qb.orderBy('raisedAmountSort', sortOrder);
    }

    const [campaigns, total] = await qb.skip(skip).take(limit).getManyAndCount();

    if (!campaigns.length) {
      return { data: [], total, page, limit };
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

    const data = campaigns.map((campaign) => ({
      ...campaign,
      ...this.buildFundraisingMetrics(
        campaign,
        raisedAmountByCampaign.get(campaign.id) ?? 0,
      ),
    }));

    return { data, total, page, limit };
  }

  async findMyCampaigns(institutionId: string, limit: number = 5) {
    const qb = this.campaignRepository
      .createQueryBuilder('campaign')
      .leftJoinAndSelect('campaign.institution', 'institution')
      .where('institution.id = :institutionId', { institutionId })
      .orderBy('campaign.createdAt', 'DESC')
      .take(limit);

    const campaigns = await qb.getMany();

    if (!campaigns.length) {
      return [];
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

  async evaluateSettlementEligibility(
    campaignId: string,
  ): Promise<EligibilityResult> {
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

  async moveToEscrowAfterGoal(campaignId: string) {
    const campaign = await this.getCampaignOrThrow(campaignId);

    if (
      ![CampaignStatus.ACTIVE, CampaignStatus.PENDING_VALIDATION].includes(
        campaign.status,
      )
    ) {
      throw new BadRequestException(
        `Campaign cannot move to escrow from status ${campaign.status}.`,
      );
    }

    const eligibility = await this.evaluateSettlementEligibility(campaignId);

    if (!eligibility.isEligible) {
      throw new BadRequestException(
        `Campaign is not eligible yet: ${eligibility.reason}`,
      );
    }

    const now = new Date();

    await this.campaignRepository.update(
      {
        id: campaignId,
        status: In([CampaignStatus.ACTIVE, CampaignStatus.PENDING_VALIDATION]),
      },
      {
        status: CampaignStatus.DOCS_PENDING,
        goalReachedAt: campaign.goalReachedAt ?? now,
        docsDeadlineAt: this.addDays(now, 30),
      },
    );

    return this.getCampaignOrThrow(campaignId);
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
            CampaignStatus.APPROVED_FOR_RELEASE,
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
        CampaignStatus.GOAL_REACHED_ESCROW,
        CampaignStatus.DOCS_PENDING,
        CampaignStatus.CLINICAL_REVIEW,
        CampaignStatus.APPROVED_FOR_RELEASE,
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
          cancellationReasonCode: 'ADMIN_CANCELLED',
          refundWindowOpensAt: new Date(),
          refundWindowClosesAt: this.addDays(new Date(), 180),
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

  async submitCampaignDocuments(
    campaignId: string,
    dto: SubmitCampaignDocsDto,
    submittedBy: string | null,
    submittedByRole: Role | null,
  ) {
    const campaign = await this.campaignRepository.findOne({
      where: { id: campaignId },
      relations: ['institution'],
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const allowedStatuses = [
      CampaignStatus.GOAL_REACHED_ESCROW,
      CampaignStatus.DOCS_PENDING,
    ];

    if (!allowedStatuses.includes(campaign.status)) {
      throw new BadRequestException(
        `Campaign cannot receive documents from status ${campaign.status}.`,
      );
    }

    if (
      submittedByRole === Role.INSTITUTION &&
      campaign.institution?.id !== submittedBy
    ) {
      throw new ConflictException(
        'Institution can only submit documents for own campaigns.',
      );
    }

    await this.campaignDocumentRepository.save(
      this.campaignDocumentRepository.create({
        campaign,
        bundleHash: dto.bundleHash,
        storageProvider: dto.storageProvider,
        storageRef: dto.storageRef,
        submittedBy,
      }),
    );

    await this.campaignOnchainAuditRepository.save(
      this.campaignOnchainAuditRepository.create({
        campaign,
        eventType: CampaignOnchainEventType.DOCS_HASH_SUBMITTED,
        payloadHash: dto.bundleHash,
      }),
    );

    await this.campaignRepository.update(
      { id: campaignId, status: In(allowedStatuses) },
      {
        status: CampaignStatus.CLINICAL_REVIEW,
        reviewStartedAt: new Date(),
      },
    );

    return this.getCampaignOrThrow(campaignId);
  }

  async reviewCampaign(
    campaignId: string,
    dto: ReviewCampaignDto,
    reviewerAdminId: string,
  ) {
    if (!reviewerAdminId) {
      throw new BadRequestException('Reviewer admin id is required.');
    }

    const campaign = await this.getCampaignOrThrow(campaignId);

    if (campaign.status !== CampaignStatus.CLINICAL_REVIEW) {
      throw new BadRequestException(
        `Campaign cannot be reviewed from status ${campaign.status}.`,
      );
    }

    await this.campaignReviewRepository.save(
      this.campaignReviewRepository.create({
        campaign,
        reviewerAdminId,
        decision: dto.decision,
        reason: dto.reason ?? null,
        decisionHash: dto.decisionHash ?? null,
      }),
    );

    await this.campaignOnchainAuditRepository.save(
      this.campaignOnchainAuditRepository.create({
        campaign,
        eventType: CampaignOnchainEventType.CLINICAL_DECISION_RECORDED,
        payloadHash: dto.decisionHash ?? null,
      }),
    );

    if (dto.decision === CampaignReviewDecision.APPROVED) {
      await this.campaignRepository.update(
        { id: campaignId, status: CampaignStatus.CLINICAL_REVIEW },
        {
          status: CampaignStatus.APPROVED_FOR_RELEASE,
          reviewDecidedAt: new Date(),
          approvedForReleaseAt: new Date(),
        },
      );
    } else {
      await this.campaignRepository.update(
        { id: campaignId, status: CampaignStatus.CLINICAL_REVIEW },
        {
          status: CampaignStatus.CANCELLED,
          reviewDecidedAt: new Date(),
          cancellationReasonCode: 'CLINICAL_REJECTED',
          refundWindowOpensAt: new Date(),
          refundWindowClosesAt: this.addDays(new Date(), 180),
        },
      );
    }

    return this.getCampaignOrThrow(campaignId);
  }

  async getCampaignAudit(campaignId: string) {
    const campaign = await this.getCampaignOrThrow(campaignId);

    const [documents, reviews, onchainEvents] = await Promise.all([
      this.campaignDocumentRepository.find({
        where: { campaign: { id: campaignId } },
        order: { submittedAt: 'DESC' },
      }),
      this.campaignReviewRepository.find({
        where: { campaign: { id: campaignId } },
        order: { decidedAt: 'DESC' },
      }),
      this.campaignOnchainAuditRepository.find({
        where: { campaign: { id: campaignId } },
        order: { createdAt: 'DESC' },
      }),
    ]);

    return {
      campaignId: campaign.id,
      status: campaign.status,
      documents,
      reviews,
      onchainEvents,
    };
  }

  private async getCampaignOrThrow(campaignId: string): Promise<Campaign> {
    const campaign = await this.campaignRepository.findOne({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return campaign;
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

  private addDays(baseDate: Date, days: number): Date {
    const nextDate = new Date(baseDate);
    nextDate.setDate(nextDate.getDate() + days);
    return nextDate;
  }
}
