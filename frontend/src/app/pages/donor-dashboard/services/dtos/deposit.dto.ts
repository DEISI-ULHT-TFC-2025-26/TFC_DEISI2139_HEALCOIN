export interface DepositDto {
  id: string;
  amount: number;
  fiatAmount: number;
  status: 'PENDING' | 'COMPLETED' | 'REJECTED';
  createdAt: string;
}

export interface DepositRequestDto {
  fiatAmount: number;
}
