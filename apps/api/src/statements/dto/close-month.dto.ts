import { IsOptional, Matches } from 'class-validator';

export class CloseMonthDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}$/)
  monthKey?: string;
}
