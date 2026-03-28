import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Campaign } from './campaign.entity';
import { CampaignDocumentStatus } from '../enums/campaign-document-status.enum';

@Entity('campaign_documents')
export class CampaignDocument {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Campaign, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'campaign_id' })
  campaign!: Campaign;

  @Column({ name: 'bundle_hash', type: 'text' })
  bundleHash!: string;

  @Column({ name: 'storage_provider', type: 'varchar' })
  storageProvider!: string;

  @Column({ name: 'storage_ref', type: 'text' })
  storageRef!: string;

  @Column({ name: 'submitted_by', type: 'varchar', nullable: true })
  submittedBy!: string | null;

  @Column({
    type: 'enum',
    enum: CampaignDocumentStatus,
    default: CampaignDocumentStatus.SUBMITTED,
  })
  status!: CampaignDocumentStatus;

  @CreateDateColumn({ name: 'submitted_at' })
  submittedAt!: Date;
}
