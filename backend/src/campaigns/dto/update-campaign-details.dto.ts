import { IsOptional, IsString, IsArray, IsUrl, IsDateString, ValidateNested, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class ExternalLinkDto {
  @IsString()
  @MaxLength(100)
  label!: string;

  @IsUrl()
  url!: string;
}

export class UpdateCampaignDetailsDto {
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
