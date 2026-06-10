import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Param,
  Query,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import { FiscalService } from './fiscal.service';
import { PdfReceiptService } from './pdf-receipt.service';
import { GetFiscalSummaryDto } from './dto/get-fiscal-summary.dto';
import { ListFiscalReportsDto } from './dto/list-fiscal-reports.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';

@Controller('fiscal')
export class FiscalController {
  constructor(
    private readonly fiscalService: FiscalService,
    private readonly pdfReceiptService: PdfReceiptService,
  ) {}

  /**
   * Generates or retrieves a fiscal report for Portuguese tax purposes (Modelo 25)
   * @requires JWT authentication
   * @returns Fiscal report with donation summary and details
   */
  @UseGuards(JwtAuthGuard)
  @Post('generate')
  generate(@Request() req, @Body() dto: GetFiscalSummaryDto) {
    const donorId = req.user?.userId ?? req.user?.id;
    if (!donorId) {
      throw new BadRequestException('Authenticated user ID missing.');
    }
    return this.fiscalService.generateReport(donorId, Number(dto.year));
  }

  /**
   * Retrieves the current (non-obsolete) fiscal report
   * @requires JWT authentication
   * @returns Current fiscal report or null if not found
   */
  @UseGuards(JwtAuthGuard)
  @Get('current')
  findCurrent(@Request() req, @Query() dto: GetFiscalSummaryDto) {
    const donorId = req.user?.userId ?? req.user?.id;
    if (!donorId) {
      throw new BadRequestException('Authenticated user ID missing.');
    }
    return this.fiscalService.findCurrent(donorId, Number(dto.year));
  }

  /**
   * Retrieves the history of fiscal reports for the authenticated donor
   * @requires JWT authentication
   * @returns List of fiscal reports
   */
  @UseGuards(JwtAuthGuard)
  @Get('my')
  findMyReports(@Request() req, @Query() dto: ListFiscalReportsDto) {
    const donorId = req.user?.userId ?? req.user?.id;
    if (!donorId) {
      throw new BadRequestException('Authenticated user ID missing.');
    }
    return this.fiscalService.findMyReports(donorId, dto.limit);
  }

  /**
   * Retrieves a specific fiscal report by ID
   * @requires JWT authentication
   * @returns Full fiscal report with details
   */
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findById(@Request() req, @Param('id') id: string) {
    const donorId = req.user?.userId ?? req.user?.id;
    if (!donorId) {
      throw new BadRequestException('Authenticated user ID missing.');
    }
    return this.fiscalService.findById(donorId, id);
  }

  /**
   * Downloads a specific fiscal report PDF by ID
   * @requires JWT authentication
   * @returns PDF buffer stream
   */
  @UseGuards(JwtAuthGuard)
  @Get(':id/pdf')
  async downloadPdf(@Request() req, @Param('id') id: string, @Res() res) {
    const donorId = req.user?.userId ?? req.user?.id;
    if (!donorId) {
      throw new BadRequestException('Authenticated user ID missing.');
    }
    const report = await this.fiscalService.findById(donorId, id);
    const pdfBuffer = await this.pdfReceiptService.generateReceipt(report);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=recibo-mecenato-${report.year}.pdf`,
      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }

  /**
   * Retrieves all fiscal reports in the system
   * @requires JWT authentication + ADMIN Role
   * @returns List of all fiscal reports
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  findAllReports(@Query() dto: ListFiscalReportsDto) {
    return this.fiscalService.findAllReports(dto.limit);
  }
}
