export class ListDonationResponseDto {
  id: string;
  amount: number;
  createdAt: string;
  txHash?: string;
  institutionName?: string;
}
