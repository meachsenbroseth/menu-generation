import { IsOptional, IsString } from 'class-validator';

export class UpdatePlanDto {
  @IsString()
  @IsOptional()
  planId?: string;

  @IsString()
  @IsOptional()
  planName?: string;
}
