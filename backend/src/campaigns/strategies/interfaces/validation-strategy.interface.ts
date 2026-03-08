import { Campaign } from '../../entities/campaign.entity';
import { EligibilityResult } from '../domain/eligibility-result';

export type CampaignValidationInput = Campaign & {
  raisedAmount: number;
};

export interface IValidationStrategy {
  evaluateEligibility(campaign: CampaignValidationInput): EligibilityResult;
}
