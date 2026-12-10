import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { MenuService } from './menu.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { CreateMenuItemDto } from './dto/create-menu-item.dto.js';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto.js';
import { UpdateMenuItemStockDto } from './dto/update-menu-item-stock.dto.js';
import { ReorderCategoriesDto } from './dto/reorder-categories.dto.js';

@Controller('menu')
@UseGuards(JwtAuthGuard)
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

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

  @Get('categories')
  async getCategories(@Req() req: Request) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.getCategories(restaurantId);
  }

  @Post('categories')
  @HttpCode(HttpStatus.CREATED)
  async createCategory(@Req() req: Request, @Body() dto: CreateCategoryDto) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.createCategory(restaurantId, dto);
  }

  @Patch('categories/reorder')
  @HttpCode(HttpStatus.OK)
  async reorderCategories(@Req() req: Request, @Body() dto: ReorderCategoriesDto) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.reorderCategories(restaurantId, dto.ids);
  }

  @Patch('categories/:id')
  @HttpCode(HttpStatus.OK)
  async updateCategory(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.updateCategory(restaurantId, id, dto);
  }

  @Delete('categories/:id')
  @HttpCode(HttpStatus.OK)
  async deleteCategory(@Req() req: Request, @Param('id') id: string) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.deleteCategory(restaurantId, id);
  }

  @Get('items')
  async getMenuItems(@Req() req: Request, @Query('tagId') tagId?: string) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.getMenuItems(restaurantId, tagId);
  }

  @Get('items/:id')
  async getMenuItem(@Req() req: Request, @Param('id') id: string) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.getMenuItem(restaurantId, id);
  }

  @Post('items')
  @HttpCode(HttpStatus.CREATED)
  async createMenuItem(@Req() req: Request, @Body() dto: CreateMenuItemDto) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.createMenuItem(restaurantId, dto);
  }

  @Patch('items/:id/stock')
  @HttpCode(HttpStatus.OK)
  async updateMenuItemStock(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateMenuItemStockDto,
  ) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.updateMenuItemStock(restaurantId, id, dto);
  }

  @Patch('items/:id')
  @HttpCode(HttpStatus.OK)
  async updateMenuItem(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.updateMenuItem(restaurantId, id, dto);
  }

  @Delete('items/:id')
  @HttpCode(HttpStatus.OK)
  async deleteMenuItem(@Req() req: Request, @Param('id') id: string) {
    const restaurantId = this.getRestaurantId(req);
    return this.menuService.deleteMenuItem(restaurantId, id);
  }
}
