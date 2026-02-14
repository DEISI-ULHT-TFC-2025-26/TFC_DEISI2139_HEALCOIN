import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { FiscalService } from './fiscal.service';
import { GetFiscalSummaryDto } from './dto/get-fiscal-summary.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('fiscal')
export class FiscalController {
  constructor(private readonly fiscalService: FiscalService) {}

  @UseGuards(JwtAuthGuard)
  @Post('generate')
  generate(@Body() dto: GetFiscalSummaryDto) {
    return this.fiscalService.generateReport(dto.nif, Number(dto.year));
  }

  @UseGuards(JwtAuthGuard)
  @Get('current')
  findCurrent(@Query() dto: GetFiscalSummaryDto) {
    return this.fiscalService.findCurrent(dto.nif, Number(dto.year));
  }
}
