import { DonationDto } from '../../donor-dashboard/services/dtos/donation.dto';

export interface PaginatedDonationItem extends DonationDto {
  status: string;
}

export interface PaginatedDonationResponse {
  data: PaginatedDonationItem[];
  total: number;
  page: number;
  limit: number;
  lastPage: number;
}
