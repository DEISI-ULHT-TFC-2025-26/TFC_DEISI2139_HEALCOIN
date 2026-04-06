export const SUPPORTED_DONOR_COUNTRIES = ['PT'] as const;

export type SupportedDonorCountry = (typeof SUPPORTED_DONOR_COUNTRIES)[number];

export const FISCAL_ID_RULES_BY_COUNTRY: Record<
  SupportedDonorCountry,
  { digits: number; pattern: RegExp }
> = {
  PT: {
    digits: 9,
    pattern: /^\d{9}$/,
  },
};
