import { IsOptional, IsString, IsEmail, MinLength } from 'class-validator';

/**
 * DTO for updating donor profile (PATCH /donors/me)
 * All fields are optional to support partial updates.
 */
export class UpdateDonorDto {
  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  mobile?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  county?: string;

  @IsOptional()
  @IsString()
  zipCode?: string;
}
