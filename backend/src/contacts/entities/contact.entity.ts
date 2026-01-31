import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    VersionColumn,
    ManyToOne,
    JoinColumn
} from 'typeorm';
import { Institution } from '../../institutions/entities/institution.entity';

@Entity('contacts')
export class Contact {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'first_name' })
    firstName: string;

    @Column({ name: 'last_name' })
    lastName: string;

    @Column()
    email: string;

    @Column({ nullable: true })
    phone: string;

    @Column({ nullable: true })
    mobile: string;

    @Column({ nullable: true })
    department: string;

    @Column({ nullable: true })
    role: string;

    @Column({ name: 'is_primary', default: false })
    isPrimary: boolean;

    @Column({ name: 'contact_method', nullable: true })
    contactMethod: string;


    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @Column({ name: 'deactivation_date', type: 'timestamp', nullable: true })
    deactivationDate: Date;

    @VersionColumn()
    version: number;

    @ManyToOne(() => Institution, (institution) => institution.contacts)
    @JoinColumn({ name: 'institution_id' })
    institution: Institution;
}