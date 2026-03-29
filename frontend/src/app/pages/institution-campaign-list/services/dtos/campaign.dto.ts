export interface CampaignInstitutionDto {
  id: string;
  name: string;
}

export interface CampaignDto {
  id: string;
  title: string;
  description: string;
  photoUrl: string | null;
  status: string;
  contractAddress: string;
  targetAmount: number | null;
  createdAt: string;
  institution: CampaignInstitutionDto;
  // Fundraising metrics computed by the backend service
  raisedAmount: number;
  progressPercent: number | null;
  remainingAmount: number | null;
  exceededAmount: number;
}
