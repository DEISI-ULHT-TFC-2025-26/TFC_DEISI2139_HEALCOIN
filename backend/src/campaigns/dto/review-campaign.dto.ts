import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { CampaignReviewDecision } from '../enums/campaign-review-decision.enum';

export class ReviewCampaignDto {
  @IsNotEmpty()
  @IsEnum(CampaignReviewDecision)
  decision: CampaignReviewDecision;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  decisionHash?: string;
}
