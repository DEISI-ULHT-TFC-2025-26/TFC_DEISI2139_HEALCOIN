/**
 * Data Transfer Object for the Campaign API response.
 * Defines the contract between the backend and any consumer (frontend, API clients).
 */
export class CampaignInstitutionResponseDto {
  id: string;
  name: string;
}

export class CampaignResponseDto {
  id: string;
  title: string;
  description: string;
  photoUrl: string | null;
  status: string;
  contractAddress: string;
  targetAmount: number | null;
  createdAt: Date;
  institution: CampaignInstitutionResponseDto;

  // Fundraising metrics computed by the service
  raisedAmount: number;
  progressPercent: number | null;
  remainingAmount: number | null;
  exceededAmount: number;
}

export class CampaignQueryParamsDto {
  limit?: number;
  search?: string;
  sort?: 'ASC' | 'DESC';
}
