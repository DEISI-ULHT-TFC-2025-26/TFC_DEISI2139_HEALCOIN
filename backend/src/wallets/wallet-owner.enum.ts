/**
 * Enum defining the types of entities that can own a blockchain wallet.
 * Used for validation logic and database storage consistency.
 */
export enum WalletOwnerType {
    DONOR = 'DONOR',             // A regular user who donates funds
    INSTITUTION = 'INSTITUTION', // A beneficiary organization receiving funds
    ADMIN = 'ADMIN',             // System administrator
}
