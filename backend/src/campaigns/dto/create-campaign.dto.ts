import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateCampaignDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  // The fundraising goal (e.g., 50000 EUR)
  @IsNotEmpty()
  @IsNumber()
  targetAmount: number;

  // We need to link the campaign to an existing Institution
  @IsNotEmpty()
  @IsUUID()
  institutionId: string;
}
