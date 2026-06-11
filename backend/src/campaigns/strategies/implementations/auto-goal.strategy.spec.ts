import { AutoGoalStrategy } from './auto-goal.strategy';
import { ValidationType } from '../../enums/validation-type.enum';
import { CampaignValidationInput } from '../interfaces/validation-strategy.interface';

describe('AutoGoalStrategy', () => {
  const strategy = new AutoGoalStrategy();

  it('should mark as ready when raised amount reaches target', () => {
    const result = strategy.evaluateEligibility({
      id: 'campaign-1',
      title: 'Campaign',
      description: 'Description',
      photoUrl: null as any,
      contractAddress: '0x123',
      targetAmount: 100,
      status: null as any,
      createdAt: new Date(),
      validationType: ValidationType.AUTO_GOAL,
      validationMetadata: null,
      releaseTxHash: null,
      refundTxHash: null,
      institution: null as any,
      donations: [],
      raisedAmount: 100,
    } as unknown as CampaignValidationInput);

    expect(result.isEligible).toBe(true);
    expect(result.readyToExecute).toBe(true);
  });

  it('should mark as not ready when target is not reached', () => {
    const result = strategy.evaluateEligibility({
      id: 'campaign-1',
      title: 'Campaign',
      description: 'Description',
      photoUrl: null as any,
      contractAddress: '0x123',
      targetAmount: 100,
      status: null as any,
      createdAt: new Date(),
      validationType: ValidationType.AUTO_GOAL,
      validationMetadata: null,
      releaseTxHash: null,
      refundTxHash: null,
      institution: null as any,
      donations: [],
      raisedAmount: 10,
    } as unknown as CampaignValidationInput);

    expect(result.isEligible).toBe(false);
    expect(result.readyToExecute).toBe(false);
  });
});
