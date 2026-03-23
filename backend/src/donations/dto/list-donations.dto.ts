import { IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class ListDonationsDto {
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  limit?: number;
}
