import { IsEnum, IsNotEmpty } from 'class-validator';
import { RoleDtoEnum } from './create-user.dto.js';

export class UpdateRoleDto {
  @IsEnum(RoleDtoEnum, {
    message: 'role must be either USER or ADMIN',
  })
  @IsNotEmpty()
  role!: RoleDtoEnum;
}
