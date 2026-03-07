import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    OneToMany,
    CreateDateColumn
} from 'typeorm';
import { Institution } from '../../institutions/entities/institution.entity';
import { Donation } from '../../donations/entities/donation.entity';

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
    @Column({ name: 'target_amount', type: 'decimal', precision: 12, scale: 2, nullable: true })
    targetAmount!: number;

    // Status: ACTIVE, ENDED, FUNDED, CANCELLED
    @Column({ default: 'ACTIVE' })
    status!: string;

    // Timestamp of campaign creation — used for sorting (newest/oldest)
    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;

    // Relation: A Campaign belongs to one Institution (The Owner)
    @ManyToOne(() => Institution, (institution) => institution.campaigns)
    @JoinColumn({ name: 'institution_id' })
    institution!: Institution;

    // Relation: A Campaign receives multiple Donations
    @OneToMany(() => Donation, (donation) => donation.campaign)
    donations!: Donation[];
}
