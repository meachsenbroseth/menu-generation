import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export enum RoleDtoEnum {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password!: string;

  @IsEnum(RoleDtoEnum, {
    message: 'role must be either USER or ADMIN',
  })
  @IsOptional()
  role: RoleDtoEnum = RoleDtoEnum.USER;

  @IsString()
  @IsOptional()
  restaurantName?: string;
}
