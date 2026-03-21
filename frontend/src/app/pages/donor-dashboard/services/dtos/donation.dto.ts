export interface DonationDto {
  id: string;
  institutionName?: string;
  amount: number;
  createdAt: string;
  txHash?: string;
}
