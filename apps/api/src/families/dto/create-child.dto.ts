import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateChildDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(0)
  age: number;

  @IsOptional()
  @IsUrl()
  avatarUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  monthlyGoalCents?: number;

  @IsOptional()
  @IsEmail()
  email?: string;

  @ValidateIf((dto) => Boolean(dto.email))
  @IsString()
  @MinLength(8)
  password?: string;
}
