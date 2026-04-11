import { IsNotEmpty, IsNumber, IsPositive, Max } from 'class-validator';

/**
 * Data Transfer Object for requesting a fiat top-up
 * Validates that the requested amount is positive and within acceptable limits
 */
export class CreateDepositDto {
  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  @Max(100000) // Max 100k EUR per top-up request
  fiatAmount: number;
}
