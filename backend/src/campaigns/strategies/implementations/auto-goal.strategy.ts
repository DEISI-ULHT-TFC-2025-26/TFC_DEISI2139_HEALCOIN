import { Injectable } from '@nestjs/common';
import { EligibilityResult } from '../domain/eligibility-result';
import {
  CampaignValidationInput,
  IValidationStrategy,
} from '../interfaces/validation-strategy.interface';

@Injectable()
export class AutoGoalStrategy implements IValidationStrategy {
  evaluateEligibility(campaign: CampaignValidationInput): EligibilityResult {
    const targetAmount = Number(campaign.targetAmount ?? 0);
    const raisedAmount = Number(campaign.raisedAmount ?? 0);

    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      return new EligibilityResult(
        false,
        'Campanha sem meta valida configurada',
        false,
      );
    }

    const isEligible = raisedAmount >= targetAmount;

    return new EligibilityResult(
      isEligible,
      isEligible ? 'Meta atingida' : 'Meta ainda nao atingida',
      isEligible,
    );
  }
}
