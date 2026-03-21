export interface FiscalReportDto {
  year: number;
  totalDonated: number;
  status: string;
  generatedAt?: string;
  pdfUrl?: string; // Optional if there's a download link
}

export interface GetFiscalSummaryDto {
  nif: string;
  year: number;
}
