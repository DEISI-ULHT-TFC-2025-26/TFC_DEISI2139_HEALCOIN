import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FiscalService } from './fiscal.service';
import { FiscalController } from './fiscal.controller';
import { FiscalReport } from './entities/fiscal-report.entity';
import { Donation } from '../donations/entities/donation.entity';
import { Donor } from '../donors/entities/donor.entity';
import { PdfReceiptService } from './pdf-receipt.service';

@Module({
  imports: [
    // Register all entities involved in the fiscal logic
    TypeOrmModule.forFeature([FiscalReport, Donation, Donor]),
  ],
  controllers: [FiscalController],
  providers: [FiscalService, PdfReceiptService],
})
export class FiscalModule {}
