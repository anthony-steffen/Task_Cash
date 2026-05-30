import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Difficulty, Frequency, TaskCategory } from '@prisma/client';

export class CreateTaskDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(0)
  rewardCents: number;

  @IsEnum(Frequency)
  frequency: Frequency;

  @IsEnum(TaskCategory)
  category: TaskCategory;

  @IsEnum(Difficulty)
  difficulty: Difficulty;

  @IsOptional()
  @IsDateString()
  dueAt?: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @IsOptional()
  @IsBoolean()
  requiresApproval?: boolean;

  @IsOptional()
  @IsBoolean()
  allowPhotoProof?: boolean;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  childIds: string[];
}
