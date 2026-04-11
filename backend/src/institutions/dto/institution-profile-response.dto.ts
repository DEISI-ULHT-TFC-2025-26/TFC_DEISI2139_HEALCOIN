/**
 * Response DTO for the authenticated institution's profile.
 * Maps institution entity fields to a clean API response.
 */
export class InstitutionProfileResponseDto {
  id!: string;
  email!: string;
  role!: string; // 'institution'
  accountId!: string;

  name!: string;
  description?: string;
  fiscalId!: string;

  walletAddress?: string;

  country!: string;
  address!: string;
  district?: string;
  county?: string;
  zipCode?: string;

  phone?: string;
  mobile?: string;

  createdAt!: Date;
  deactivationDate?: Date;
  version!: number;

  /** Initials derived from the institution name (e.g. "HC" for "HealCoin") */
  initials!: string;
}
