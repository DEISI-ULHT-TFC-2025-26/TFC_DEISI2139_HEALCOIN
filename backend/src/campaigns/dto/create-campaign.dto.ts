import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

/**
 * Data Transfer Object for creating a new Campaign
 * Triggers blockchain smart contract deployment via HealFactory
 */
export class CreateCampaignDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty()
  @IsNumber()
  targetAmount: number; // Fundraising goal in EUR or tokens

  @IsNotEmpty()
  @IsUUID()
  institutionId: string; // UUID of the beneficiary Institution
}
