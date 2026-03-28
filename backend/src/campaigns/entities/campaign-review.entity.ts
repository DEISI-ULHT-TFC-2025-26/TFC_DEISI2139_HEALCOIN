import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Campaign } from './campaign.entity';
import { CampaignReviewDecision } from '../enums/campaign-review-decision.enum';

@Entity('campaign_reviews')
export class CampaignReview {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Campaign, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'campaign_id' })
  campaign!: Campaign;

  @Column({ name: 'reviewer_admin_id', type: 'varchar' })
  reviewerAdminId!: string;

  @Column({
    type: 'enum',
    enum: CampaignReviewDecision,
  })
  decision!: CampaignReviewDecision;

  @Column({ type: 'text', nullable: true })
  reason!: string | null;

  @Column({ name: 'decision_hash', type: 'text', nullable: true })
  decisionHash!: string | null;

  @CreateDateColumn({ name: 'decided_at' })
  decidedAt!: Date;
}
