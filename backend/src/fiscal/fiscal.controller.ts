import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { FiscalService } from './fiscal.service';
import { GetFiscalSummaryDto } from './dto/get-fiscal-summary.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('fiscal')
export class FiscalController {
  constructor(private readonly fiscalService: FiscalService) {}

  /**
   * Generates or retrieves a fiscal report for Portuguese tax purposes (Modelo 25)
   * @requires JWT authentication
   * @returns Fiscal report with donation summary and details
   */
  @UseGuards(JwtAuthGuard)
  @Post('generate')
  generate(@Body() dto: GetFiscalSummaryDto) {
    return this.fiscalService.generateReport(dto.nif, Number(dto.year));
  }

  /**
   * Retrieves the current (non-obsolete) fiscal report
   * @requires JWT authentication
   * @returns Current fiscal report or null if not found
   */
  @UseGuards(JwtAuthGuard)
  @Get('current')
  findCurrent(@Query() dto: GetFiscalSummaryDto) {
    return this.fiscalService.findCurrent(dto.nif, Number(dto.year));
  }
}
