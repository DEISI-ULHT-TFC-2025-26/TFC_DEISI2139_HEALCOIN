export class ListFiscalReportResponseDto {
  id: string;
  year: number;
  totalDonated: number;
  status: string;
  generatedAt: string;
  donorName?: string;
  donorNif?: string;
}
