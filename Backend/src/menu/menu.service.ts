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
import { UpdateMenuItemStockDto } from './dto/update-menu-item-stock.dto.js';

const MENU_ITEM_TAGS_INCLUDE = {
  tags: {
    include: {
      tag: true,
    },
  },
} as const;

const CATEGORY_ITEMS_INCLUDE = {
  items: {
    orderBy: { sortOrder: 'asc' as const },
    include: MENU_ITEM_TAGS_INCLUDE,
  },
} as const;

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  private serializeTag(tag: any) {
    return {
      id: tag.id,
      name: tag.name,
      nameKm: tag.nameKm ?? null,
      color: tag.color ?? null,
    };
  }

  public serializeItem(item: any) {
    const priceUsd = Number(item.priceUsd);
    const priceKhr = Math.round(priceUsd * 4000);
    const tags = Array.isArray(item.tags)
      ? item.tags
          .map((link: any) => (link?.tag ? this.serializeTag(link.tag) : this.serializeTag(link)))
          .filter((tag: any) => Boolean(tag?.id))
          .sort((a: any, b: any) => a.name.localeCompare(b.name))
      : [];

    return {
      id: item.id,
      name: item.name,
      description: item.description ?? '',
      priceUsd,
      priceKhr,
      imageUrl: item.imageUrl ?? null,
      image: item.imageUrl ?? '',
      isAvailable: item.isAvailable,
      // Never default a missing value to "in stock": the column is NOT NULL with a
      // DB default, so anything other than `true` means the item is not sellable.
      inStock: item.inStock,
      sortOrder: item.sortOrder,
      categoryId: item.categoryId,
      category: item.categoryId,
      restaurantId: item.restaurantId,
      tags,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  private serializePublicItem(item: any) {
    const serialized = this.serializeItem(item);
    return {
      id: serialized.id,
      name: serialized.name,
      description: serialized.description,
      priceUsd: serialized.priceUsd,
      priceKhr: serialized.priceKhr,
      imageUrl: serialized.imageUrl,
      image: serialized.image,
      isAvailable: serialized.isAvailable,
      inStock: serialized.inStock,
      sortOrder: serialized.sortOrder,
      categoryId: serialized.categoryId,
      category: serialized.category,
      tags: serialized.tags,
    };
  }

  private async assertTagIds(restaurantId: string, tagIds: string[] | undefined) {
    const uniqueIds = Array.from(new Set(tagIds ?? []));

    if (uniqueIds.length === 0) {
      return uniqueIds;
    }

    const tags = await this.prisma.tag.findMany({
      where: {
        id: { in: uniqueIds },
        restaurantId,
      },
      select: { id: true },
    });

    if (tags.length !== uniqueIds.length) {
      throw new BadRequestException('One or more tags are invalid for this restaurant.');
    }

    return uniqueIds;
  }

  private async assertCategoryNameAvailable(
    restaurantId: string,
    name: string,
    exceptId?: string,
  ) {
    const existing = await this.prisma.category.findFirst({
      where: {
        restaurantId,
        name: { equals: name, mode: 'insensitive' },
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('A category with this name already exists.');
    }
  }

  async getCategories(restaurantId: string) {
    const categories = await this.prisma.category.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
      include: {
        ...CATEGORY_ITEMS_INCLUDE,
      },
    });

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      nameKm: cat.nameKm,
      sortOrder: cat.sortOrder,
      restaurantId: cat.restaurantId,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
      items: cat.items.map((item) => this.serializeItem(item)),
    }));
  }

  async getMenuItems(restaurantId: string, tagId?: string) {
    const items = await this.prisma.menuItem.findMany({
      where: {
        restaurantId,
        ...(tagId
          ? {
              tags: {
                some: { tagId },
              },
            }
          : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: MENU_ITEM_TAGS_INCLUDE,
    });

    return items.map((item) => this.serializeItem(item));
  }

  async getMenuItem(restaurantId: string, id: string) {
    const item = await this.prisma.menuItem.findUnique({
      where: { id },
      include: MENU_ITEM_TAGS_INCLUDE,
    });

    if (!item || item.restaurantId !== restaurantId) {
      throw new NotFoundException('Menu item not found.');
    }

    return this.serializeItem(item);
  }

  async createCategory(restaurantId: string, dto: CreateCategoryDto) {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Category name cannot be empty.');
    }

    await this.assertCategoryNameAvailable(restaurantId, name);

    try {
      const category = await this.prisma.category.create({
        data: {
          name,
          nameKm: dto.nameKm ?? null,
          sortOrder: dto.sortOrder ?? 0,
          restaurantId,
        },
        include: { items: true },
      });

      return {
        id: category.id,
        name: category.name,
        nameKm: category.nameKm,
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

    const name = dto.name?.trim();
    if (dto.name !== undefined && !name) {
      throw new BadRequestException('Category name cannot be empty.');
    }
    if (name) {
      await this.assertCategoryNameAvailable(restaurantId, name, id);
    }

    try {
      const updated = await this.prisma.category.update({
        where: { id },
        data: {
          ...(name !== undefined && { name }),
          ...(dto.nameKm !== undefined && { nameKm: dto.nameKm }),
          ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        },
        include: CATEGORY_ITEMS_INCLUDE,
      });

      return {
        id: updated.id,
        name: updated.name,
        nameKm: updated.nameKm,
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

  async reorderCategories(restaurantId: string, ids: string[]) {
    await this.prisma.$transaction(async (tx) => {
      const ownedCategories = await tx.category.findMany({
        where: { restaurantId },
        select: { id: true },
      });
      const ownedIds = new Set(ownedCategories.map((category) => category.id));

      if (ids.some((id) => !ownedIds.has(id))) {
        throw new NotFoundException('Category not found.');
      }
      if (new Set(ids).size !== ids.length || ids.length !== ownedCategories.length) {
        throw new BadRequestException('Category order must include every category exactly once.');
      }

      for (const [sortOrder, id] of ids.entries()) {
        await tx.category.update({
          where: { id },
          data: { sortOrder },
        });
      }
    });

    return this.getCategories(restaurantId);
  }

  async deleteCategory(restaurantId: string, id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { items: true } } },
    });

    if (!category || category.restaurantId !== restaurantId) {
      throw new NotFoundException('Category not found.');
    }

    if (category._count.items > 0) {
      throw new ConflictException(
        `Cannot delete category "${category.name}" while it contains ${category._count.items} menu item(s). Move or delete the items first.`,
      );
    }

    try {
      await this.prisma.category.delete({
        where: { id },
      });
    } catch (err: any) {
      if (err.code === 'P2003') {
        throw new ConflictException(
          'Cannot delete this category while it contains menu items. Move or delete the items first.',
        );
      }
      throw err;
    }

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

    const tagIds = await this.assertTagIds(restaurantId, dto.tagIds);

    const data = {
      name: dto.name.trim(),
      description: dto.description ?? null,
      priceUsd: dto.priceUsd,
      imageUrl: dto.imageUrl ?? null,
      isAvailable: dto.isAvailable ?? true,
      inStock: dto.inStock ?? true,
      sortOrder: dto.sortOrder ?? 0,
      categoryId: dto.categoryId,
      restaurantId,
    };

    if (tagIds.length === 0) {
      const item = await this.prisma.menuItem.create({
        data,
        include: MENU_ITEM_TAGS_INCLUDE,
      });

      return this.serializeItem(item);
    }

    const item = await this.prisma.$transaction(async (tx) => {
      const created = await tx.menuItem.create({ data });

      await tx.menuItemTag.createMany({
        data: tagIds.map((tagId) => ({ menuItemId: created.id, tagId })),
      });

      return tx.menuItem.findUnique({
        where: { id: created.id },
        include: MENU_ITEM_TAGS_INCLUDE,
      });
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

    const tagIds = dto.tagIds !== undefined
      ? await this.assertTagIds(restaurantId, dto.tagIds)
      : undefined;

    const data = {
      ...(dto.name !== undefined && { name: dto.name.trim() }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.priceUsd !== undefined && { priceUsd: dto.priceUsd }),
      ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
      ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
      ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
      ...(dto.inStock !== undefined && { inStock: dto.inStock }),
      ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
    };

    if (tagIds === undefined) {
      const updated = await this.prisma.menuItem.update({
        where: { id },
        data,
        include: MENU_ITEM_TAGS_INCLUDE,
      });

      return this.serializeItem(updated);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.menuItem.update({ where: { id }, data });

      await tx.menuItemTag.deleteMany({ where: { menuItemId: id } });

      if (tagIds.length > 0) {
        await tx.menuItemTag.createMany({
          data: tagIds.map((tagId) => ({ menuItemId: id, tagId })),
        });
      }

      return tx.menuItem.findUnique({
        where: { id },
        include: MENU_ITEM_TAGS_INCLUDE,
      });
    });

    return this.serializeItem(updated);
  }

  async updateMenuItemStock(
    restaurantId: string,
    id: string,
    dto: UpdateMenuItemStockDto,
  ) {
    const item = await this.prisma.menuItem.findUnique({
      where: { id },
    });

    if (!item || item.restaurantId !== restaurantId) {
      throw new NotFoundException('Menu item not found.');
    }

    const updated = await this.prisma.menuItem.update({
      where: { id },
      data: { inStock: dto.inStock },
      include: MENU_ITEM_TAGS_INCLUDE,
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
              include: MENU_ITEM_TAGS_INCLUDE,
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
        nameKm: cat.nameKm,
        sortOrder: cat.sortOrder,
        items: cat.items.map((item) => this.serializePublicItem(item)),
      })),
    };
  }
}
