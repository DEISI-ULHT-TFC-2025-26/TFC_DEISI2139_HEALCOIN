import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { SUPPORTED_DONOR_COUNTRIES } from '../donor-registration-rules';
import { IsNif } from './is-nif.validator';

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
  @Transform(({ value }) => String(value ?? '').trim().toUpperCase())
  @IsIn(SUPPORTED_DONOR_COUNTRIES, {
    message: `Unsupported country. Supported countries: ${SUPPORTED_DONOR_COUNTRIES.join(', ')}`,
  })
  country: string;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => String(value ?? '').trim())
  @IsNif({ message: 'O NIF fornecido não é válido.' })
  fiscalId: string; // Portuguese NIF (Tax Identification Number)
}
