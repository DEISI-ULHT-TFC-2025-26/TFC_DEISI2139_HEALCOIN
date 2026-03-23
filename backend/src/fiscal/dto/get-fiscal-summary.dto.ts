import { IsNotEmpty, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class GetFiscalSummaryDto {
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  year: number;
}
