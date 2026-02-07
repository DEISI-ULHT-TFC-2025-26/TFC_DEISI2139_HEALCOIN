import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn
} from 'typeorm';
import { Donor } from '../../donors/entities/donor.entity';
//import { Campaign } from '../../campaigns/entities/campaign.entity';

@Entity('donations')
export class Donation {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    // --- FINANCIAL DATA ---

    // Amount in FIAT (e.g., Euros) at the moment of donation.
    // Essential for the 'Modelo 25' tax declaration.
    @Column({ name: 'amount_fiat', type: 'decimal', precision: 10, scale: 2 })
    amountFiat!: number;

    // Amount in Crypto Tokens (e.g., 50 HLC)
    @Column({ name: 'amount_token', type: 'decimal', precision: 18, scale: 8 })
    amountToken!: number;

    @Column({ length: 3, default: 'EUR' })
    currency!: string;

    // --- FISCAL SNAPSHOT ---

    // We store the Donor's NIF explicitly here to ensure tax record immutability.
    // Even if the user updates their profile later, this donation record remains valid.
    @Column({ name: 'donor_nif', nullable: true })
    donorNif!: string;

    // --- BLOCKCHAIN PROOF ---

    // The transaction hash on the blockchain. Verifies the transfer to the Campaign Contract.
    @Column({ name: 'tx_hash', unique: true })
    txHash!: string;

    @Column({ default: 'PENDING' }) // PENDING, CONFIRMED
    status!: string;

    @CreateDateColumn({ name: 'donation_date' })
    donationDate!: Date;

    // --- RELATIONS ---

    // Who gave the money?
    @ManyToOne(() => Donor, { nullable: false })
    @JoinColumn({ name: 'donor_id' })
    donor!: Donor;

    /**
    // Where did the money go? (To the Campaign/Contract)
    @ManyToOne(() => Campaign, (campaign) => campaign.donations, { nullable: false })
    @JoinColumn({ name: 'campaign_id' })
    campaign!: Campaign;
        **/
}