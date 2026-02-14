import { IsNotEmpty, IsNumber, IsString, IsUUID } from 'class-validator';

export class CreateDonationDto {
  // We use NIF to easily link to our existing test donor
  @IsNotEmpty()
  @IsString()
  donorNif: string;

  // The amount in Fiat (e.g., 50.00 EUR)
  @IsNotEmpty()
  @IsNumber()
  amountFiat: number;

  // The UUID of the Campaign receiving the donation
  @IsNotEmpty()
  @IsUUID()
  campaignId: string;
}
