import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  IsArray,
  IsUrl,
  IsDateString,
  ValidateNested,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ValidationType } from '../enums/validation-type.enum';
import { CampaignModelType } from '../enums/campaign-model-type.enum';
import { CampaignCategory } from '../enums/campaign-category.enum';
import { ExternalLinkDto } from './update-campaign-details.dto';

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

  // Optional rich-content detail fields (can also be set later via PATCH /:id/details)
  @IsOptional()
  @IsString()
  longDescription?: string;

  @IsOptional()
  @IsString()
  photoUrl?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExternalLinkDto)
  externalLinks?: ExternalLinkDto[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  expectedImpact?: string;

  @IsOptional()
  @IsDateString()
  deadline?: string;
}
