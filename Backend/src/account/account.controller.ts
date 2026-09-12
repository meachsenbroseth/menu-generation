import {
  Controller,
  Patch,
  Body,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { AccountService } from './account.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdatePasswordDto } from './dto/update-password.dto.js';

@Controller('account')
@UseGuards(JwtAuthGuard)
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Patch('profile')
  @HttpCode(HttpStatus.OK)
  async updateProfile(@Req() req: Request, @Body() dto: UpdateProfileDto) {
    const userId = (req.user as any)?.id;
    const user = await this.accountService.updateProfile(userId, dto);
    return { user };
  }

  @Patch('password')
  @HttpCode(HttpStatus.OK)
  async updatePassword(@Req() req: Request, @Body() dto: UpdatePasswordDto) {
    const userId = (req.user as any)?.id;
    return this.accountService.updatePassword(
      userId,
      dto.currentPassword,
      dto.newPassword,
    );
  }
}
