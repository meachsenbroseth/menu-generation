import { IsEnum, IsNotEmpty } from 'class-validator';

export enum UserStatusDtoEnum {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export class UpdateStatusDto {
  @IsEnum(UserStatusDtoEnum, {
    message: 'status must be either ACTIVE or SUSPENDED',
  })
  @IsNotEmpty()
  status!: UserStatusDtoEnum;
}
