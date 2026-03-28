import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { ValidationType } from '../enums/validation-type.enum';
import { CampaignModelType } from '../enums/campaign-model-type.enum';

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

  @IsNotEmpty()
  @IsEnum(ValidationType)
  validationType: ValidationType;

  @IsOptional()
  @IsObject()
  validationMetadata?: Record<string, unknown>;

  @IsOptional()
  @IsEnum(CampaignModelType)
  modelType?: CampaignModelType;

  @IsOptional()
  @IsNumber()
  minClinicalAmount?: number;
}
