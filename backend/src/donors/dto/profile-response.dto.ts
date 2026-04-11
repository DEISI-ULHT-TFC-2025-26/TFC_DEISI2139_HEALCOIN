/**
 * Response DTO for donor profile endpoint.
 * Includes complete donor data + initials for convenience (e.g., frontend avatars).
 * Wallet/balance data is handled separately by `/balance` endpoint.
 */
export class ProfileResponseDto {
  // Core identity
  userId!: string; // Donor ID (profile)
  email!: string;
  role!: string; // 'donor'
  accountId!: string; // Auth account ID

  // Profile data
  firstName!: string;
  lastName!: string;
  initials!: string; // e.g. "JD" for John Doe

  // Registration & location
  fiscalId!: string;
  country!: string;
  address!: string;
  district?: string;
  county?: string;
  zipCode?: string;

  // Contact
  phone?: string;
  mobile?: string;

  // System metadata
  createdAt!: Date;
  deactivationDate?: Date;
  version!: number;
}
