import { BadRequestException, Injectable } from '@nestjs/common';
import { ValidationType } from '../enums/validation-type.enum';
import { AutoGoalStrategy } from './implementations/auto-goal.strategy';
import { ManualAdminStrategy } from './implementations/manual-admin.strategy';
import { IValidationStrategy } from './interfaces/validation-strategy.interface';

@Injectable()
export class ValidationStrategyFactory {
  constructor(
    private readonly autoGoalStrategy: AutoGoalStrategy,
    private readonly manualAdminStrategy: ManualAdminStrategy,
  ) {}

  getStrategy(validationType: ValidationType): IValidationStrategy {
    switch (validationType) {
      case ValidationType.AUTO_GOAL:
        return this.autoGoalStrategy;
      case ValidationType.MANUAL_ADMIN:
        return this.manualAdminStrategy;
      default:
        throw new BadRequestException(
          `Unsupported validation type: ${validationType}`,
        );
    }
  }
}
