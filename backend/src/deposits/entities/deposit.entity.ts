import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('deposits')
export class Deposit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'donor_id' })
  donorId: string;

  @Column({ name: 'wallet_address' })
  walletAddress: string;

  // Real fiat money sent (e.g., EUR)
  @Column('decimal', { precision: 10, scale: 2, name: 'fiat_amount' })
  fiatAmount: number;

  // Amount converted to HealCoins
  @Column('decimal', { precision: 10, scale: 2, name: 'token_amount' })
  tokenAmount: number;

  // Blockchain receipt (only filled after Admin approval)
  @Column({ name: 'transaction_hash', nullable: true })
  transactionHash: string;

  // PENDING, COMPLETED, or REJECTED
  @Column({ default: 'PENDING' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
