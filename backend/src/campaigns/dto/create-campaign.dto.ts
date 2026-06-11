import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';
import { ValidationType } from '../enums/validation-type.enum';
import { CampaignModelType } from '../enums/campaign-model-type.enum';
import { CampaignCategory } from '../enums/campaign-category.enum';

/**
 * Data Transfer Object for creating a new Campaign
 * Triggers blockchain smart contract deployment via HealFactory
 */
export class CreateCampaignDto {
  @IsNotEmpty()
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  targetAmount!: number; // Fundraising goal in EUR or tokens (must be > 0)

  @IsOptional()
  @IsEnum(CampaignCategory)
  category?: CampaignCategory;

  @IsNotEmpty()
  @IsEnum(ValidationType)
  validationType!: ValidationType;

  @IsOptional()
  @IsObject()
  validationMetadata?: Record<string, unknown>;

  @IsOptional()
  @IsEnum(CampaignModelType)
  modelType?: CampaignModelType;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minClinicalAmount?: number; // Minimum clinical validation amount (>= 0)
}
