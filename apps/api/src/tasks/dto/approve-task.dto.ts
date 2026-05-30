import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class ApproveTaskDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  approvedRewardCents?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
