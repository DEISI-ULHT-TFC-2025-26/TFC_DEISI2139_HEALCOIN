import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Donation } from '../donations/entities/donation.entity';
import { FiscalReport } from './entities/fiscal-report.entity';
import { Donor } from '../donors/entities/donor.entity';
import { FiscalReportStatus } from './enums/fiscal-report-status.enum';

@Injectable()
export class FiscalService {
  constructor(
    @InjectRepository(Donation)
    private readonly donationRepository: Repository<Donation>,

    @InjectRepository(FiscalReport)
    private readonly reportRepository: Repository<FiscalReport>,

    @InjectRepository(Donor)
    private readonly donorRepository: Repository<Donor>,
  ) {}

  /**
   * Generates or Retrieves a Fiscal Report.
   * OPTIMIZATION: If a report already exists and data hasn't changed,
   * returns the existing one instead of creating duplicates.
   */
  async generateReport(nif: string, year: number): Promise<FiscalReport> {
    // 1. Validate Donor existence
    const donor = await this.donorRepository.findOne({
      where: { fiscalId: nif },
    });
    if (!donor) {
      throw new NotFoundException(`No donor found with NIF ${nif}`);
    }

    // 2. Fetch all CONFIRMED donations for the requested year
    const allDonations = await this.donationRepository.find({
      where: {
        donorNif: nif,
        status: 'CONFIRMED',
      },
      relations: ['campaign'],
      order: { donationDate: 'ASC' },
    });

    // Filter by year in memory (Simple approach for MVP)
    const donationsOfYear = allDonations.filter(
      (d) => new Date(d.donationDate).getFullYear() === year,
    );

    if (donationsOfYear.length === 0) {
      throw new BadRequestException(
        `No confirmed donations found for NIF ${nif} in ${year}.`,
      );
    }

    // 3. Calculate Current Metrics (Total Amount & Count)
    const currentTotal = donationsOfYear.reduce(
      (acc, curr) => acc + Number(curr.amountFiat),
      0,
    );
    const currentCount = donationsOfYear.length;

    // 4. Check for an existing CURRENT report
    const existingReport = await this.reportRepository.findOne({
      where: {
        donorNif: nif,
        year: year,
        status: FiscalReportStatus.CURRENT,
      },
    });

    // --- SMART CHECK START ---
    if (existingReport) {
      // Optimization: If Total Amount AND Number of Donations are the same,
      // we assume nothing changed. Return the existing report.
      if (
        Number(existingReport.totalDonated) === currentTotal &&
        existingReport.details?.length === currentCount
      ) {
        // Log for debugging
        console.log(
          `Report for ${nif}/${year} is up to date. Returning existing.`,
        );
        return existingReport;
      }

      // If data changed, mark the old one as OBSOLETE
      console.log(`Data changed for ${nif}/${year}. Generating new version.`);
      existingReport.status = FiscalReportStatus.OBSOLETE;
      await this.reportRepository.save(existingReport);
    }
    // --- SMART CHECK END ---

    // 5. Prepare the Snapshot (List of donations details)
    const detailsSnapshot = donationsOfYear.map((d) => ({
      id: d.id,
      date: d.donationDate,
      amount: Number(d.amountFiat),
      currency: d.currency,
      txHash: d.txHash,
      campaignTitle: d.campaign ? d.campaign.title : 'Unknown Campaign',
    }));

    // 6. Create and Save the NEW Report
    const newReport = this.reportRepository.create({
      donor: donor, // Link to Donor Entity
      donorNif: nif,
      year: year,
      totalDonated: currentTotal,
      details: detailsSnapshot,
      status: FiscalReportStatus.CURRENT,
    });

    return this.reportRepository.save(newReport);
  }

  /**
   * Get the current valid report for a user/year
   */
  async findCurrent(nif: string, year: number): Promise<FiscalReport> {
    const report = await this.reportRepository.findOne({
      where: {
        donorNif: nif,
        year: year,
        status: FiscalReportStatus.CURRENT,
      },
    });

    if (!report) {
      throw new NotFoundException(
        'No report generated yet. Please generate one first.',
      );
    }

    return report;
  }
}
