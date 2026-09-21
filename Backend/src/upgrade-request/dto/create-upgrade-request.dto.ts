import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateUpgradeRequestDto {
  @IsString()
  @IsNotEmpty()
  requestedPlanId: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class RejectUpgradeRequestDto {
  @IsOptional()
  @IsString()
  note?: string;
}
