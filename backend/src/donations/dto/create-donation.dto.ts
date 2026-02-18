import { IsNotEmpty, IsNumber, IsString, IsUUID } from 'class-validator';

/**
 * Data Transfer Object for creating a donation record (TESTING ONLY)
 * In production, donations would be detected via blockchain event listeners
 */
export class CreateDonationDto {
  @IsNotEmpty()
  @IsString()
  donorNif: string; // Portuguese NIF to identify the donor

  @IsNotEmpty()
  @IsNumber()
  amountFiat: number; // Donation amount in EUR

  @IsNotEmpty()
  @IsUUID()
  campaignId: string; // UUID of the target Campaign
}
