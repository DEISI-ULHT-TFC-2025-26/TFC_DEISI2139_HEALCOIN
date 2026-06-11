import { ValidationType } from '../../enums/validation-type.enum';
import { ManualAdminStrategy } from './manual-admin.strategy';
import { CampaignValidationInput } from '../interfaces/validation-strategy.interface';

describe('ManualAdminStrategy', () => {
  const strategy = new ManualAdminStrategy();

  const baseCampaign = {
    id: 'campaign-1',
    title: 'Campaign',
    description: 'Description',
    photoUrl: null as any,
    contractAddress: '0x123',
    targetAmount: 100,
    status: null as any,
    createdAt: new Date(),
    validationType: ValidationType.MANUAL_ADMIN,
    validationMetadata: null,
    releaseTxHash: null,
    refundTxHash: null,
    institution: null as any,
    donations: [],
  };

  it('should not be ready without explicit admin approval', () => {
    const result = strategy.evaluateEligibility({
      ...baseCampaign,
      raisedAmount: 100,
      validationMetadata: { adminApproved: false },
    } as unknown as CampaignValidationInput);

    expect(result.isEligible).toBe(true);
    expect(result.readyToExecute).toBe(false);
  });

  it('should be ready when goal is met and admin approval exists', () => {
    const result = strategy.evaluateEligibility({
      ...baseCampaign,
      raisedAmount: 120,
      validationMetadata: { adminApproved: true },
    } as unknown as CampaignValidationInput);

    expect(result.isEligible).toBe(true);
    expect(result.readyToExecute).toBe(true);
  });
});
