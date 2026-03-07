import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { Institution } from '../../institutions/entities/institution.entity';
import { Donation } from '../../donations/entities/donation.entity';
import { CampaignStatus } from '../enums/campaign-status.enum';
import { ValidationType } from '../enums/validation-type.enum';

@Entity('campaigns')
export class Campaign {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ nullable: true })
  photoUrl!: string;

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

  // Relation: A Campaign belongs to one Institution (The Owner)
  @ManyToOne(() => Institution, (institution) => institution.campaigns)
  @JoinColumn({ name: 'institution_id' })
  institution!: Institution;

  // Relation: A Campaign receives multiple Donations
  @OneToMany(() => Donation, (donation) => donation.campaign)
  donations!: Donation[];
}
