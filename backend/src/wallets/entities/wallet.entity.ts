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
import { Institution } from '../../institutions/entities/institution.entity';

@Entity('wallets')
export class Wallet {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    // Public Ethereum address (Safe to share, e.g., 0x123...)
    @Column({ unique: true })
    address!: string;

    // The Private Key used to sign transactions.
    // In Production: This stores the AES-256 encrypted string.
    // In MVP: It might temporarily hold the plain key, but the column name reflects the target architecture.
    @Column({ name: 'encrypted_private_key', type: 'text' })
    encryptedPrivateKey!: string;

    // Initialization Vector (IV) required to decrypt the private key.
    // Essential for AES-256 security. Nullable if encryption is not yet applied.
    @Column({ name: 'iv', nullable: true })
    iv!: string;

    // Discriminator field to know if this wallet belongs to a 'DONOR' or 'INSTITUTION'
    @Column({ name: 'owner_type' })
    ownerType!: string;

    // Operational status (e.g., ACTIVE, SUSPENDED)
    @Column({ default: 'ACTIVE' })
    status!: string;

    // Optimistic locking version (auto-incremented on every save to prevent race conditions)
    @VersionColumn()
    version!: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;

    // --- RELATIONSHIPS ---

    // Connection to the Donor entity (if ownerType is DONOR)
    @OneToOne(() => Donor, (donor) => donor.wallet, { nullable: true })
    @JoinColumn({ name: 'donor_id' })
    donor!: Donor;

    // Connection to the Institution entity (if ownerType is INSTITUTION)
    @OneToOne(() => Institution, (institution) => institution.wallet, { nullable: true })
    @JoinColumn({ name: 'institution_id' })
    institution!: Institution;
}
