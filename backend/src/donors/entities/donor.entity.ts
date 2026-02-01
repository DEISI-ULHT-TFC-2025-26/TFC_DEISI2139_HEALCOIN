import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    OneToOne,
    VersionColumn,
    UpdateDateColumn
} from 'typeorm';
import { Wallet } from '../../wallets/entities/wallet.entity';

@Entity('donors')
export class Donor {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    email: string;

    @Column()
    password: string;

    @Column({ name: 'first_name' })
    firstName: string;

    @Column({ name: 'last_name' })
    lastName: string;

    // Coluna necessária para o Auth
    @Column({ default: 'donor' })
    role: string;

    @Column({ name: 'fiscal_id', nullable: true })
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

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'deactivation_date', type: 'timestamp', nullable: true, default: null})
    deactivationDate: Date;

    @VersionColumn()
    version: number;

    @OneToOne(() => Wallet, (wallet) => wallet.donor, { nullable: true })
    wallet: Wallet;
}
