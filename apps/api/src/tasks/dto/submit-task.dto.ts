import { IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class SubmitTaskDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observation?: string;

  @IsOptional()
  @IsUrl()
  proofPhotoUrl?: string;
}
