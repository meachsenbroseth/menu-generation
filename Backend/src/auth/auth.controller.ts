import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: false }) res: Response) {
    const user = await this.auth.register(
      dto.email,
      dto.password,
      dto.name,
      dto.restaurantName,
      res,
    );
    res.json({ user });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: false }) res: Response) {
    const user = await this.auth.login(dto.email, dto.password, res);
    res.json({ user });
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Res({ passthrough: false }) res: Response) {
    const rawToken = (req.cookies as Record<string, string>)?.['refresh_token'];
    if (!rawToken) {
      res.status(HttpStatus.UNAUTHORIZED).json({ message: 'No refresh token.' });
      return;
    }
    const result = await this.auth.refresh(rawToken, res);
    res.json(result);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: false }) res: Response) {
    const rawToken = (req.cookies as Record<string, string>)?.['refresh_token'];
    const result = await this.auth.logout(rawToken, res);
    res.json(result);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: ResetPasswordDto, @Res({ passthrough: false }) res: Response) {
    const result = await this.auth.resetPassword(dto.token, dto.password, res);
    res.json(result);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: Request) {
    return { user: req.user };
  }
}
