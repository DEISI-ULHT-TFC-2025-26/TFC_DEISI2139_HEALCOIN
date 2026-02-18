/**
 * User role definitions for Role-Based Access Control (RBAC)
 * Used in authentication and authorization guards
 */
export enum Role {
  DONOR = 'donor',              // Regular users who make donations
  ADMIN = 'admin',              // System administrators
  INSTITUTION = 'institution',  // Beneficiary healthcare institutions
}
