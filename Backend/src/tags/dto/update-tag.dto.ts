import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class UpdateTagDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(40)
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  nameKm?: string | null;

  @IsString()
  @IsOptional()
  @Matches(/^#([0-9a-fA-F]{6})$/, {
    message: 'Color must be a hex value such as #0A400C.',
  })
  color?: string | null;
}
