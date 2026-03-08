import { Injectable } from '@nestjs/common';
import { EligibilityResult } from '../domain/eligibility-result';
import {
  CampaignValidationInput,
  IValidationStrategy,
} from '../interfaces/validation-strategy.interface';

@Injectable()
export class ManualAdminStrategy implements IValidationStrategy {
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

    if (!isEligible) {
      return new EligibilityResult(false, 'Meta ainda nao atingida', false);
    }

    const hasAdminApproval = this.hasExplicitAdminApproval(
      campaign.validationMetadata,
    );

    return new EligibilityResult(
      true,
      hasAdminApproval
        ? 'Meta atingida e aprovada por Admin'
        : 'Meta atingida, falta aprovacao do Admin',
      hasAdminApproval,
    );
  }

  private hasExplicitAdminApproval(
    metadata: Record<string, unknown> | null,
  ): boolean {
    if (!metadata || typeof metadata !== 'object') {
      return false;
    }

    if (metadata.adminApproved === true || metadata.approvedByAdmin === true) {
      return true;
    }

    const adminApproval = metadata.adminApproval;

    if (adminApproval === true) {
      return true;
    }

    if (
      adminApproval &&
      typeof adminApproval === 'object' &&
      !Array.isArray(adminApproval)
    ) {
      return (adminApproval as Record<string, unknown>).approved === true;
    }

    return false;
  }
}
