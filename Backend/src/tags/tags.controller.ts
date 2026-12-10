import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { TagsService } from './tags.service.js';
import { CreateTagDto } from './dto/create-tag.dto.js';
import { UpdateTagDto } from './dto/update-tag.dto.js';

@Controller('tags')
@UseGuards(JwtAuthGuard)
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  private getRestaurantId(req: Request): string {
    const user = req.user as any;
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
  async getTags(@Req() req: Request) {
    const restaurantId = this.getRestaurantId(req);
    return this.tagsService.getTags(restaurantId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createTag(@Req() req: Request, @Body() dto: CreateTagDto) {
    const restaurantId = this.getRestaurantId(req);
    return this.tagsService.createTag(restaurantId, dto);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updateTag(@Req() req: Request, @Param('id') id: string, @Body() dto: UpdateTagDto) {
    const restaurantId = this.getRestaurantId(req);
    return this.tagsService.updateTag(restaurantId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteTag(@Req() req: Request, @Param('id') id: string) {
    const restaurantId = this.getRestaurantId(req);
    return this.tagsService.deleteTag(restaurantId, id);
  }
}
