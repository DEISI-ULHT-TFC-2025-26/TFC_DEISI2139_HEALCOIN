import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  VersionColumn,
  OneToOne,
  Unique,
} from 'typeorm';
import { Wallet } from '../../wallets/entities/wallet.entity';

@Entity('donors')
@Unique('UQ_donors_country_fiscal_id', ['country', 'fiscalId'])
export class Donor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'first_name' })
  firstName: string;

  @Column({ name: 'last_name', nullable: true }) // Admin might not have last name
  lastName: string;

  // --- Fields that Admin does NOT have (Nullable) ---

  @Column({ name: 'fiscal_id', nullable: true, length: 32 }) // Admin doesn't have NIF
  fiscalId: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  mobile: string;

  @Column({ nullable: true, length: 2 }) // Admin doesn't need address
  country: string;

  @Column({ nullable: true }) // Admin doesn't need address
  address: string;

  @Column({ nullable: true })
  district: string;

  @Column({ nullable: true })
  county: string;

  @Column({ name: 'zip_code', nullable: true })
  zipCode: string;

  // --- System Fields ---

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({
    name: 'deactivation_date',
    type: 'timestamp',
    nullable: true,
    default: null,
  })
  deactivationDate: Date;

  @VersionColumn()
  version: number;

  @OneToOne(() => Wallet, (wallet) => wallet.donor, { nullable: true })
  wallet: Wallet; // Admin wallet is null
}
