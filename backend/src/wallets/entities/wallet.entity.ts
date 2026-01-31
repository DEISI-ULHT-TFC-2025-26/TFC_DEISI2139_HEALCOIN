import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    OneToOne,
    JoinColumn,
    VersionColumn
} from 'typeorm';
import { Donor } from '../../donors/entities/donor.entity';

@Entity('wallets')
export class Wallet {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    address: string;

    @Column({ name: 'private_key' })
    privateKey: string;

    @Column({ name: 'owner_type' })
    ownerType: string;

    @Column({ default: 'ACTIVE' })
    status: string;

    @VersionColumn()
    version: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @OneToOne(() => Donor, (donor) => donor.wallet, { nullable: true })
    @JoinColumn({ name: 'donor_id' })
    donor: Donor;

}