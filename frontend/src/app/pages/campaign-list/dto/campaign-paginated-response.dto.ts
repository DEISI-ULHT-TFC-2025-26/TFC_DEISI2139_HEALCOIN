import { CampaignDto } from '../../../campaigns/dto/campaign-response.dto';

export interface CampaignPaginatedResponseDto {
  data: CampaignDto[];
  total: number;
  page: number;
  limit: number;
}
