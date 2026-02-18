import { IsEmail, IsNotEmpty, MinLength, IsString } from 'class-validator';

/**
 * Data Transfer Object for creating a new Donor account
 * Also triggers automatic custodial wallet creation
 */
export class CreateDonorDto {
  @IsNotEmpty()
  @IsString()
  firstName: string;

  @IsNotEmpty()
  @IsString()
  lastName: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsString()
  @IsNotEmpty()
  country: string;

  @IsString()
  @IsNotEmpty()
  fiscalId: string; // Portuguese NIF (Tax Identification Number)
}
