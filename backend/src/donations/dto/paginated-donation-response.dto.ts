import { ListDonationResponseDto } from './list-donations-response.dto';

export class PaginatedDonationItemDto extends ListDonationResponseDto {
  status: string;
}

export class PaginatedDonationResponseDto {
  data: PaginatedDonationItemDto[];
  total: number;
  page: number;
  limit: number;
  lastPage: number;
}
