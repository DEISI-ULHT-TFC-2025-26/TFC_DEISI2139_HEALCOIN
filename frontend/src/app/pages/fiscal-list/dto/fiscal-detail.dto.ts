export interface FiscalReportDetailItemDto {
  id: string;
  date: string | Date;
  amount: number;
  currency: string;
  txHash: string;
  campaignTitle: string;
}

export interface FiscalReportDetailDto {
  id: string;
  year: number;
  donorNif: string;
  totalDonated: number;
  status: 'CURRENT' | 'OBSOLETE';
  generatedAt: string;
  details: FiscalReportDetailItemDto[];
}
