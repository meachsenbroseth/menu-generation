import {
  Controller,
  Get,
  Patch,
  Delete,
  Body,
  Query,
  Req,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AccountService } from './account.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateSettingsDto } from './dto/update-settings.dto.js';
import { UpdatePasswordDto } from './dto/update-password.dto.js';

@Controller('account')
@UseGuards(JwtAuthGuard)
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get()
  async getAccount(@Req() req: Request) {
    const userId = (req.user as any)?.id;
    return this.accountService.getAccount(userId);
  }

  @Get('settings/slug-availability')
  async checkSlugAvailability(
    @Req() req: Request,
    @Query('slug') slug?: string,
  ) {
    const userId = (req.user as any)?.id;
    return this.accountService.checkSlugAvailability(userId, slug);
  }

  @Patch('profile')
  @HttpCode(HttpStatus.OK)
  async updateProfile(@Req() req: Request, @Body() dto: UpdateProfileDto) {
    const userId = (req.user as any)?.id;
    const user = await this.accountService.updateProfile(userId, dto);
    return { user };
  }

  @Patch('settings')
  @HttpCode(HttpStatus.OK)
  async updateSettings(@Req() req: Request, @Body() dto: UpdateSettingsDto) {
    const userId = (req.user as any)?.id;
    return this.accountService.updateSettings(userId, dto);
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

  @Delete()
  @HttpCode(HttpStatus.OK)
  async deleteAccount(
    @Req() req: Request,
    @Res({ passthrough: false }) res: Response,
  ) {
    const userId = (req.user as any)?.id;
    const result = await this.accountService.deleteAccount(userId);
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');
    return res.json(result);
  }
}
