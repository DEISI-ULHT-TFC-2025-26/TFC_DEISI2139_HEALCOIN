/**
 * Production environment configuration.
 * Replace apiBase with the real production API URL before deploying.
 */
export const environment = {
  production: true,

  /** Full URL of the deployed NestJS API. Override via CI/CD env substitution. */
  apiBase: 'https://api.healcoin.pt/api/v1',
};
