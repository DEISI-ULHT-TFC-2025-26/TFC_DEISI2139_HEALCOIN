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
    id: string;

    @Column({ unique: true })
    address: string;

    // Chave privada encriptada (AES-256)
    @Column({ name: 'encrypted_private_key', type: 'text' })
    encryptedPrivateKey: string;

    // Vector de Inicialização para a desencriptação
    @Column({ name: 'iv', nullable: true })
    iv: string;

    // 'DONOR' ou 'INSTITUTION'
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

    @OneToOne(() => Institution, (institution) => institution.wallet, { nullable: true })
    @JoinColumn({ name: 'institution_id' })
    institution: Institution;
}
