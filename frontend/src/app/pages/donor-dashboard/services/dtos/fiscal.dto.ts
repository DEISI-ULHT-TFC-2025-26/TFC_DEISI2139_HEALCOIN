export interface FiscalReportSummaryDto {
  id: string;
  year: number;
  totalDonated: number;
  status: string; // 'CURRENT' ou 'OBSOLETE'
  generatedAt: string;
}

export interface GenerateFiscalReportDto {
  year: number;
}

