import { IsBoolean } from 'class-validator';

export class ReopenStatementDto {
  @IsBoolean()
  confirm: boolean;
}
