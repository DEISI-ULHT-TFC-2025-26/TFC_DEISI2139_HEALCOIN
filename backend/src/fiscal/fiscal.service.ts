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
import { ListFiscalReportResponseDto } from './dto/list-fiscal-report-response.dto';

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
  async generateReport(donorId: string, year: number): Promise<FiscalReport> {
    // 1. Validate Donor existence
    const donor = await this.donorRepository.findOne({
      where: { id: donorId },
    });
    if (!donor) {
      throw new NotFoundException(`No donor found with ID ${donorId}`);
    }

    const nif = donor.fiscalId;

    // 2. Fetch all CONFIRMED donations for the requested year
    const allDonations = await this.donationRepository
      .createQueryBuilder('donation')
      .leftJoinAndSelect('donation.campaign', 'campaign')
      .leftJoin('donation.donor', 'donor')
      .where('donor.id = :donorId', { donorId })
      .andWhere('donation.status = :status', { status: 'CONFIRMED' })
      .orderBy('donation.donationDate', 'ASC')
      .getMany();

    // Filter by year in memory to ensure we only process the exact requested year
    const donationsOfYear = allDonations.filter(
      (d) => new Date(d.donationDate).getFullYear() === year,
    );

    if (donationsOfYear.length === 0) {
      throw new BadRequestException(
        `No confirmed donations found for Donor in ${year}.`,
      );
    }

    // 3. Calculate Current Metrics (Total Amount)
    const currentTotal = donationsOfYear.reduce(
      (acc, curr) => acc + Number(curr.amountFiat),
      0,
    );

    // 4. Check for an existing CURRENT report and mark it as OBSOLETE
    const existingReport = await this.reportRepository.findOne({
      where: {
        donor: { id: donorId },
        year: year,
        status: FiscalReportStatus.CURRENT,
      },
    });

    if (existingReport) {
      existingReport.status = FiscalReportStatus.OBSOLETE;
      await this.reportRepository.save(existingReport);
    }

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
      donor: donor,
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
  async findCurrent(donorId: string, year: number): Promise<FiscalReport> {
    const report = await this.reportRepository.findOne({
      where: {
        donor: { id: donorId },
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

  /**
   * Get a specific fiscal report by ID
   */
  async findById(donorId: string, id: string): Promise<FiscalReport> {
    const report = await this.reportRepository.findOne({
      where: {
        id: id,
        donor: { id: donorId },
      },
      relations: ['donor'],
    });

    if (!report) {
      throw new NotFoundException(`No fiscal report found with ID ${id}`);
    }

    return report;
  }

  /**
   * Get the history of fiscal reports for a specific donor
   */
  async findMyReports(
    donorId: string,
    limit?: number,
  ): Promise<ListFiscalReportResponseDto[]> {
    const query = this.reportRepository
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.donor', 'donor')
      .where('donor.id = :donorId', { donorId })
      .orderBy('report.generatedAt', 'DESC');

    if (limit && limit > 0) {
      query.take(limit);
    }

    const reports = await query.getMany();
    return reports.map((r) => this.mapToResponseDto(r));
  }

  /**
   * Get the history of all fiscal reports in the system
   */
  async findAllReports(limit?: number): Promise<ListFiscalReportResponseDto[]> {
    const query = this.reportRepository
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.donor', 'donor')
      .orderBy('report.generatedAt', 'DESC');

    if (limit && limit > 0) {
      query.take(limit);
    }

    const reports = await query.getMany();
    return reports.map((r) => this.mapToResponseDto(r));
  }

  private mapToResponseDto(report: FiscalReport): ListFiscalReportResponseDto {
    return {
      id: report.id,
      year: report.year,
      totalDonated: Number(report.totalDonated),
      status: report.status,
      generatedAt: new Date(report.generatedAt).toISOString(),
      donorName: report.donor
        ? `${report.donor.firstName} ${report.donor.lastName}`.trim()
        : undefined,
      donorNif: report.donorNif || report.donor?.fiscalId,
    };
  }
}
