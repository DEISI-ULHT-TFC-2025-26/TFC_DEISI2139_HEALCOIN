import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  VersionColumn,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { Contact } from '../../contacts/entities/contact.entity';
import { Wallet } from '../../wallets/entities/wallet.entity';
import { Campaign } from '../../campaigns/entities/campaign.entity';

@Entity('institutions')
export class Institution {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  password: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ name: 'wallet_address', nullable: true })
  walletAddress: string;

  @Column({ name: 'fiscal_id', unique: true })
  fiscalId: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  mobile: string;

  @Column()
  country: string;

  @Column()
  address: string;

  @Column({ nullable: true })
  district: string;

  @Column({ nullable: true })
  county: string;

  @Column({ name: 'zip_code', nullable: true })
  zipCode: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'deactivation_date', type: 'timestamp', nullable: true })
  deactivationDate: Date;

  @VersionColumn()
  version: number;

  @OneToMany(() => Contact, (contact) => contact.institution)
  contacts: Contact[];

  @OneToOne(() => Wallet, (wallet) => wallet.institution)
  wallet: Wallet;

  @OneToMany(() => Campaign, (campaign) => campaign.institution)
  campaigns: Campaign[];
}
