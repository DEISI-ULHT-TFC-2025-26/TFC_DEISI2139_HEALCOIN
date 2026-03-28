import { BadRequestException } from '@nestjs/common';
import { ValidationType } from '../enums/validation-type.enum';
import { AutoGoalStrategy } from './implementations/auto-goal.strategy';
import { ManualAdminStrategy } from './implementations/manual-admin.strategy';
import { ValidationStrategyFactory } from './validation-strategy.factory';

describe('ValidationStrategyFactory', () => {
  const autoGoalStrategy = new AutoGoalStrategy();
  const manualAdminStrategy = new ManualAdminStrategy();
  const factory = new ValidationStrategyFactory(
    autoGoalStrategy,
    manualAdminStrategy,
  );

  it('should return AutoGoalStrategy for AUTO_GOAL', () => {
    const strategy = factory.getStrategy(ValidationType.AUTO_GOAL);

    expect(strategy).toBe(autoGoalStrategy);
  });

  it('should return ManualAdminStrategy for MANUAL_ADMIN', () => {
    const strategy = factory.getStrategy(ValidationType.MANUAL_ADMIN);

    expect(strategy).toBe(manualAdminStrategy);
  });

  it('should throw for unsupported validation type', () => {
    expect(() => factory.getStrategy('INVALID_TYPE' as ValidationType)).toThrow(
      BadRequestException,
    );
  });
});
