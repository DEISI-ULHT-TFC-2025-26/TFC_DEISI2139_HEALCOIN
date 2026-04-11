import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('gas_sponsorship_limits')
@Index(['walletAddress'], { unique: true })
export class GasSponsorshipLimit {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'wallet_address', unique: true })
  walletAddress!: string;

  @Column({ name: 'top_up_count', type: 'int', default: 0 })
  topUpCount!: number;

  @Column({ name: 'window_start_at', type: 'timestamptz', nullable: true })
  windowStartAt!: Date | null;

  @Column({ name: 'last_top_up_at', type: 'timestamptz', nullable: true })
  lastTopUpAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
