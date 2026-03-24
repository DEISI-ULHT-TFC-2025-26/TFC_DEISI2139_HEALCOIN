export interface FiscalReportStatus {
  status: 'CURRENT' | 'OBSOLETE';
}

export interface FiscalListDto {
  id: string;
  year: number;
  totalDonated: number;
  status: string;
  generatedAt: string;
}
