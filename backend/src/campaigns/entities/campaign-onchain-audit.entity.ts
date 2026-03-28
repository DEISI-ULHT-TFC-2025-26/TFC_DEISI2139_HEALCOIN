import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Campaign } from './campaign.entity';
import { CampaignOnchainEventType } from '../enums/campaign-onchain-event-type.enum';

@Entity('campaign_onchain_audit')
export class CampaignOnchainAudit {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Campaign, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'campaign_id' })
  campaign!: Campaign;

  @Column({ name: 'event_type', type: 'enum', enum: CampaignOnchainEventType })
  eventType!: CampaignOnchainEventType;

  @Column({ name: 'tx_hash', type: 'text', nullable: true })
  txHash!: string | null;

  @Column({ name: 'block_number', type: 'bigint', nullable: true })
  blockNumber!: string | null;

  @Column({ name: 'payload_hash', type: 'text', nullable: true })
  payloadHash!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
