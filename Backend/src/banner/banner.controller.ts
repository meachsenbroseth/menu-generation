import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { BannerService } from './banner.service.js';
import { CreateBannerDto } from './dto/create-banner.dto.js';
import { UpdateBannerDto } from './dto/update-banner.dto.js';
import { ReorderBannersDto } from './dto/reorder-banners.dto.js';

@Controller('banners')
@UseGuards(JwtAuthGuard)
export class BannerController {
  constructor(private readonly bannerService: BannerService) {}

  private getRestaurantId(req: Request): string {
    const user = (req.user as any);
    if (user?.role === 'ADMIN') {
      throw new ForbiddenException('Admin users cannot access restaurant features.');
    }
    const restaurantId = user?.restaurantId;
    if (!restaurantId) {
      throw new ForbiddenException('No restaurant associated with this user.');
    }
    return restaurantId;
  }

  @Get()
  async getBanners(@Req() req: Request) {
    const restaurantId = this.getRestaurantId(req);
    return this.bannerService.getBanners(restaurantId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createBanner(@Req() req: Request, @Body() dto: CreateBannerDto) {
    const restaurantId = this.getRestaurantId(req);
    return this.bannerService.createBanner(restaurantId, dto);
  }

  @Patch('reorder')
  @HttpCode(HttpStatus.OK)
  async reorderBanners(@Req() req: Request, @Body() dto: ReorderBannersDto) {
    const restaurantId = this.getRestaurantId(req);
    return this.bannerService.reorderBanners(restaurantId, dto.ids);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updateBanner(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateBannerDto,
  ) {
    const restaurantId = this.getRestaurantId(req);
    return this.bannerService.updateBanner(restaurantId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteBanner(@Req() req: Request, @Param('id') id: string) {
    const restaurantId = this.getRestaurantId(req);
    return this.bannerService.deleteBanner(restaurantId, id);
  }
}
