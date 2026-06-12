import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  Unique,
} from 'typeorm';
import { Institution } from '../../institutions/entities/institution.entity';
import { Donation } from '../../donations/entities/donation.entity';
import { CampaignStatus } from '../enums/campaign-status.enum';
import { ValidationType } from '../enums/validation-type.enum';
import { CampaignModelType } from '../enums/campaign-model-type.enum';
import { CampaignCategory } from '../enums/campaign-category.enum';

@Entity('campaigns')
@Unique('UQ_campaign_institution_title', ['institution', 'title'])
export class Campaign {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({
    type: 'enum',
    enum: CampaignCategory,
    nullable: true, // nullable para compatibilidade com campanhas existentes sem categoria
    default: null,
  })
  category!: CampaignCategory | null;

  @Column({ nullable: true, length: 2048 })
  photoUrl!: string;

  @Column({ name: 'long_description', type: 'text', nullable: true })
  longDescription!: string | null;

  @Column({ name: 'external_links', type: 'jsonb', nullable: true })
  externalLinks!: Array<{ label: string; url: string }> | null;

  @Column({ name: 'expected_impact', type: 'varchar', nullable: true })
  expectedImpact!: string | null;

  @Column({ name: 'deadline', type: 'timestamptz', nullable: true })
  deadline!: Date | null;

  // The Smart Contract Address for this specific campaign on the Blockchain
  @Column({ name: 'contract_address', unique: true })
  contractAddress!: string;

  // Fundraising target (e.g., 1000.00 EUR or Tokens)
  @Column({
    name: 'target_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  targetAmount!: number;

  @Column({
    type: 'enum',
    enum: CampaignStatus,
    default: CampaignStatus.ACTIVE,
  })
  status!: CampaignStatus;

  // Timestamp of campaign creation — used for sorting (newest/oldest)
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @Column({
    name: 'validation_type',
    type: 'enum',
    enum: ValidationType,
    default: ValidationType.MANUAL_ADMIN,
  })
  validationType!: ValidationType;

  @Column({ name: 'validation_metadata', type: 'jsonb', nullable: true })
  validationMetadata!: Record<string, unknown> | null;

  @Column({ name: 'release_tx_hash', type: 'text', nullable: true })
  releaseTxHash!: string | null;

  @Column({ name: 'refund_tx_hash', type: 'text', nullable: true })
  refundTxHash!: string | null;

  @Column({
    name: 'model_type',
    type: 'enum',
    enum: CampaignModelType,
    default: CampaignModelType.ALL_OR_NOTHING,
  })
  modelType!: CampaignModelType;

  @Column({
    name: 'min_clinical_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  minClinicalAmount!: number | null;

  @Column({ name: 'goal_reached_at', type: 'timestamptz', nullable: true })
  goalReachedAt!: Date | null;

  @Column({ name: 'docs_deadline_at', type: 'timestamptz', nullable: true })
  docsDeadlineAt!: Date | null;

  @Column({ name: 'review_started_at', type: 'timestamptz', nullable: true })
  reviewStartedAt!: Date | null;

  @Column({ name: 'review_decided_at', type: 'timestamptz', nullable: true })
  reviewDecidedAt!: Date | null;

  @Column({
    name: 'approved_for_release_at',
    type: 'timestamptz',
    nullable: true,
  })
  approvedForReleaseAt!: Date | null;

  @Column({
    name: 'refund_window_opens_at',
    type: 'timestamptz',
    nullable: true,
  })
  refundWindowOpensAt!: Date | null;

  @Column({
    name: 'refund_window_closes_at',
    type: 'timestamptz',
    nullable: true,
  })
  refundWindowClosesAt!: Date | null;

  @Column({ name: 'cancellation_reason_code', type: 'varchar', nullable: true })
  cancellationReasonCode!: string | null;

  // Relation: A Campaign belongs to one Institution (The Owner)
  @ManyToOne(() => Institution, (institution) => institution.campaigns)
  @JoinColumn({ name: 'institution_id' })
  institution!: Institution;

  // Relation: A Campaign receives multiple Donations
  @OneToMany(() => Donation, (donation) => donation.campaign)
  donations!: Donation[];
}
