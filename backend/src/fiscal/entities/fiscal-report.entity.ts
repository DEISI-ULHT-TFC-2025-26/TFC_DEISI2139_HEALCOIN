import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { FiscalReportStatus } from '../enums/fiscal-report-status.enum';
import { Donor } from '../../donors/entities/donor.entity';

@Entity('fiscal_reports')
export class FiscalReport {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // The tax year this report refers to (e.g., 2025)
  @Column({ name: 'fiscal_year' })
  year: number;

  // Snapshot of the Donor's NIF at the moment of generation.
  // We store this explicitly to ensure the document remains historically accurate
  // even if the user updates their profile NIF later.
  @Column({ name: 'donor_nif' })
  donorNif: string;

  // The total aggregated amount eligible for tax deduction
  @Column({ name: 'total_donated', type: 'decimal', precision: 10, scale: 2 })
  totalDonated: number;

  // JSON Snapshot containing the list of specific donations included in this report.
  // Format: [{ date: '2025-01-01', amount: 50, txHash: '0x...', campaign: 'Help Kids' }]
  @Column({ type: 'jsonb', nullable: true })
  details: any;

  // Status of the report.
  // 'CURRENT' means this is the valid version.
  // 'OBSOLETE' means a newer version has been generated (e.g., after a new donation).
  @Column({
    type: 'enum',
    enum: FiscalReportStatus,
    default: FiscalReportStatus.CURRENT,
  })
  status: FiscalReportStatus;

  @CreateDateColumn({ name: 'generated_at' })
  generatedAt: Date;

  // --- RELATIONSHIPS ---

  // Link to the Donor who owns this report.
  // 'nullable: false' ensures a report cannot exist without a donor.
  @ManyToOne(() => Donor, { nullable: false })
  @JoinColumn({ name: 'donor_id' }) // Creates a foreign key column 'donor_id' in the DB
  donor: Donor;
}
