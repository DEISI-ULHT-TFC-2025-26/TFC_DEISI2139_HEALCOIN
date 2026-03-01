import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsPositive, IsUUID } from 'class-validator';

export class CreateDonationDto {
  @IsNotEmpty()
  @IsUUID()
  campaignId!: string;

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  amount!: number;
}
