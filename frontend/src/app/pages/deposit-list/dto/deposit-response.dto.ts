export interface DepositResponseDto {
  id: string;
  donorId: string;
  fiatAmount: number;
  status: 'PENDING' | 'COMPLETED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
}

export interface DepositRequestSuccessResponse {
  message: string;
  deposit: DepositResponseDto;
}
