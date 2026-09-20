import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { CreateMenuItemDto } from './dto/create-menu-item.dto.js';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto.js';

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  public serializeItem(item: any) {
    const priceUsd = Number(item.priceUsd);
    const priceKhr = Math.round(priceUsd * 4000);
    return {
      id: item.id,
      name: item.name,
      description: item.description ?? '',
      priceUsd,
      priceKhr,
      imageUrl: item.imageUrl ?? null,
      image: item.imageUrl ?? '',
      isAvailable: item.isAvailable,
      sortOrder: item.sortOrder,
      categoryId: item.categoryId,
      category: item.categoryId,
      restaurantId: item.restaurantId,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  async getCategories(restaurantId: string) {
    const categories = await this.prisma.category.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      sortOrder: cat.sortOrder,
      restaurantId: cat.restaurantId,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
      items: cat.items.map((item) => this.serializeItem(item)),
    }));
  }

  async createCategory(restaurantId: string, dto: CreateCategoryDto) {
    try {
      const category = await this.prisma.category.create({
        data: {
          name: dto.name.trim(),
          sortOrder: dto.sortOrder ?? 0,
          restaurantId,
        },
        include: { items: true },
      });

      return {
        id: category.id,
        name: category.name,
        sortOrder: category.sortOrder,
        restaurantId: category.restaurantId,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
        items: [],
      };
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new ConflictException('A category with this name already exists.');
      }
      throw err;
    }
  }

  async updateCategory(restaurantId: string, id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!category || category.restaurantId !== restaurantId) {
      throw new NotFoundException('Category not found.');
    }

    try {
      const updated = await this.prisma.category.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name.trim() }),
          ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        },
        include: { items: true },
      });

      return {
        id: updated.id,
        name: updated.name,
        sortOrder: updated.sortOrder,
        restaurantId: updated.restaurantId,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
        items: updated.items.map((item) => this.serializeItem(item)),
      };
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new ConflictException('A category with this name already exists.');
      }
      throw err;
    }
  }

  async deleteCategory(restaurantId: string, id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category || category.restaurantId !== restaurantId) {
      throw new NotFoundException('Category not found.');
    }

    await this.prisma.category.delete({
      where: { id },
    });

    return { success: true };
  }

  async createMenuItem(restaurantId: string, dto: CreateMenuItemDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category || category.restaurantId !== restaurantId) {
      throw new BadRequestException('Invalid category for this restaurant.');
    }

    const restaurant = this.prisma.restaurant?.findUnique
      ? await this.prisma.restaurant.findUnique({
          where: { id: restaurantId },
          include: {
            owner: {
              include: { plan: true },
            },
          },
        })
      : null;

    const planName = restaurant?.owner?.plan?.name ?? 'Starter';
    const maxAllowed = restaurant?.owner?.plan?.maxMenuItems ?? 20;
    if (maxAllowed !== -1 && this.prisma.menuItem?.count) {
      const currentCount = await this.prisma.menuItem.count({
        where: { restaurantId },
      });
      if (currentCount >= maxAllowed) {
        throw new ForbiddenException(
          `Menu item limit reached for your plan (${planName}: ${maxAllowed}). Upgrade to add more.`,
        );
      }
    }

    const item = await this.prisma.menuItem.create({
      data: {
        name: dto.name.trim(),
        description: dto.description ?? null,
        priceUsd: dto.priceUsd,
        imageUrl: dto.imageUrl ?? null,
        isAvailable: dto.isAvailable ?? true,
        sortOrder: dto.sortOrder ?? 0,
        categoryId: dto.categoryId,
        restaurantId,
      },
    });

    return this.serializeItem(item);
  }

  async updateMenuItem(restaurantId: string, id: string, dto: UpdateMenuItemDto) {
    const item = await this.prisma.menuItem.findUnique({
      where: { id },
    });

    if (!item || item.restaurantId !== restaurantId) {
      throw new NotFoundException('Menu item not found.');
    }

    if (dto.categoryId && dto.categoryId !== item.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });

      if (!category || category.restaurantId !== restaurantId) {
        throw new BadRequestException('Invalid category for this restaurant.');
      }
    }

    const updated = await this.prisma.menuItem.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.priceUsd !== undefined && { priceUsd: dto.priceUsd }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
      },
    });

    return this.serializeItem(updated);
  }

  async deleteMenuItem(restaurantId: string, id: string) {
    const item = await this.prisma.menuItem.findUnique({
      where: { id },
    });

    if (!item || item.restaurantId !== restaurantId) {
      throw new NotFoundException('Menu item not found.');
    }

    await this.prisma.menuItem.delete({
      where: { id },
    });

    return { success: true };
  }

  async getPublicMenu(slug: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { slug },
      include: {
        owner: {
          select: {
            phone: true,
          },
        },
        bannerSlides: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
        categories: {
          orderBy: { sortOrder: 'asc' },
          include: {
            items: {
              where: { isAvailable: true },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found.');
    }

    return {
      restaurant: {
        name: restaurant.name,
        slug: restaurant.slug,
        address: restaurant.address ?? '',
        phone: restaurant.phoneNumbers || restaurant.owner?.phone || '',
        phoneNumbers: restaurant.phoneNumbers ?? '',
        facebookUrl: restaurant.facebookUrl ?? '',
        telegramUrl: restaurant.telegramUrl ?? '',
        instagramUrl: restaurant.instagramUrl ?? '',
        lineUrl: restaurant.lineUrl ?? '',
        tiktokUrl: restaurant.tiktokUrl ?? '',
        googleMapsUrl: restaurant.googleMapsUrl ?? '',
        logoUrl: restaurant.logoUrl ?? null,
        defaultCurrency: restaurant.defaultCurrency,
        defaultLanguage: restaurant.defaultLanguage,
        menuTemplate: restaurant.menuTemplate ?? 'classic',
      },
      banners: (restaurant.bannerSlides || []).map((b) => ({
        id: b.id,
        imageUrl: b.imageUrl,
        title: b.title ?? '',
        subtitle: b.subtitle ?? '',
        sortOrder: b.sortOrder,
      })),
      categories: restaurant.categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        sortOrder: cat.sortOrder,
        items: cat.items.map((item) => this.serializeItem(item)),
      })),
    };
  }
}
