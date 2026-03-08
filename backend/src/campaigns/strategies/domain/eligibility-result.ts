export class EligibilityResult {
  constructor(
    public readonly isEligible: boolean,
    public readonly reason: string,
    public readonly readyToExecute: boolean,
  ) {}
}
