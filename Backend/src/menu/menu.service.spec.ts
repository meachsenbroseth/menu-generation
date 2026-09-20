import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MenuService } from './menu.service.js';
import { NotFoundException, BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';

describe('MenuService', () => {
  let service: MenuService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      restaurant: {
        findUnique: vi.fn(),
      },
      category: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      menuItem: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };

    service = new MenuService(prismaMock);
  });

  describe('getCategories', () => {
    it('returns categories with serialized items ordered by sortOrder', async () => {
      prismaMock.category.findMany.mockResolvedValue([
        {
          id: 'cat_1',
          name: 'Drinks',
          sortOrder: 1,
          restaurantId: 'rest_1',
          createdAt: new Date(),
          updatedAt: new Date(),
          items: [
            {
              id: 'item_1',
              name: 'Iced Coffee',
              description: 'Cold brew',
              priceUsd: 2.0,
              imageUrl: 'https://example.com/coffee.png',
              isAvailable: true,
              sortOrder: 0,
              categoryId: 'cat_1',
              restaurantId: 'rest_1',
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          ],
        },
      ]);

      const result = await service.getCategories('rest_1');
      expect(prismaMock.category.findMany).toHaveBeenCalledWith({
        where: { restaurantId: 'rest_1' },
        orderBy: { sortOrder: 'asc' },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      });
      expect(result).toHaveLength(1);
      expect(result[0].items[0].priceUsd).toBe(2.0);
      expect(result[0].items[0].priceKhr).toBe(8000);
      expect(result[0].items[0].image).toBe('https://example.com/coffee.png');
      expect(result[0].items[0].category).toBe('cat_1');
    });
  });

  describe('createCategory', () => {
    it('creates a category with sortOrder and empty items', async () => {
      prismaMock.category.create.mockResolvedValue({
        id: 'cat_2',
        name: 'Desserts',
        sortOrder: 0,
        restaurantId: 'rest_1',
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      });

      const result = await service.createCategory('rest_1', { name: 'Desserts' });
      expect(result.id).toBe('cat_2');
      expect(result.name).toBe('Desserts');
      expect(result.items).toEqual([]);
    });

    it('throws ConflictException if category name exists', async () => {
      prismaMock.category.create.mockRejectedValue({ code: 'P2002' });
      await expect(service.createCategory('rest_1', { name: 'Desserts' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('updateCategory', () => {
    it('throws NotFoundException if category does not belong to restaurant', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_1',
        restaurantId: 'other_rest',
      });

      await expect(
        service.updateCategory('rest_1', 'cat_1', { name: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('updates category name and sortOrder', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_1',
        name: 'Food',
        sortOrder: 0,
        restaurantId: 'rest_1',
        items: [],
      });
      prismaMock.category.update.mockResolvedValue({
        id: 'cat_1',
        name: 'Special Food',
        sortOrder: 2,
        restaurantId: 'rest_1',
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      });

      const result = await service.updateCategory('rest_1', 'cat_1', {
        name: 'Special Food',
        sortOrder: 2,
      });
      expect(result.name).toBe('Special Food');
      expect(result.sortOrder).toBe(2);
    });
  });

  describe('deleteCategory', () => {
    it('deletes category if owned by restaurant', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_1',
        restaurantId: 'rest_1',
      });
      prismaMock.category.delete.mockResolvedValue({});

      const result = await service.deleteCategory('rest_1', 'cat_1');
      expect(result).toEqual({ success: true });
    });

    it('throws NotFoundException if category does not belong to restaurant', async () => {
      prismaMock.category.findUnique.mockResolvedValue(null);
      await expect(service.deleteCategory('rest_1', 'cat_1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('createMenuItem', () => {
    it('throws BadRequestException if category does not exist or belong to restaurant', async () => {
      prismaMock.category.findUnique.mockResolvedValue(null);

      await expect(
        service.createMenuItem('rest_1', {
          name: 'Burger',
          priceUsd: 5.5,
          categoryId: 'cat_invalid',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates menu item with serialized output', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_1',
        restaurantId: 'rest_1',
      });
      prismaMock.menuItem.create.mockResolvedValue({
        id: 'item_1',
        name: 'Burger',
        description: 'Juicy burger',
        priceUsd: 5.5,
        imageUrl: null,
        isAvailable: true,
        sortOrder: 0,
        categoryId: 'cat_1',
        restaurantId: 'rest_1',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.createMenuItem('rest_1', {
        name: 'Burger',
        description: 'Juicy burger',
        priceUsd: 5.5,
        categoryId: 'cat_1',
      });

      expect(result.id).toBe('item_1');
      expect(result.priceUsd).toBe(5.5);
      expect(result.priceKhr).toBe(22000);
      expect(result.category).toBe('cat_1');
    });

    it('throws ForbiddenException if plan maxMenuItems limit is reached', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_1',
        restaurantId: 'rest_1',
      });
      prismaMock.restaurant.findUnique.mockResolvedValue({
        id: 'rest_1',
        owner: {
          plan: { name: 'Starter', maxMenuItems: 20 },
        },
      });
      prismaMock.menuItem.count = vi.fn().mockResolvedValue(20);

      await expect(
        service.createMenuItem('rest_1', {
          name: 'Extra Burger',
          priceUsd: 5.5,
          categoryId: 'cat_1',
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateMenuItem', () => {
    it('throws NotFoundException if menu item not found', async () => {
      prismaMock.menuItem.findUnique.mockResolvedValue(null);
      await expect(
        service.updateMenuItem('rest_1', 'item_non_existent', { name: 'New' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException if changing to category belonging to another restaurant', async () => {
      prismaMock.menuItem.findUnique.mockResolvedValue({
        id: 'item_1',
        categoryId: 'cat_1',
        restaurantId: 'rest_1',
      });
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_other',
        restaurantId: 'other_rest',
      });

      await expect(
        service.updateMenuItem('rest_1', 'item_1', { categoryId: 'cat_other' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('updates item successfully', async () => {
      prismaMock.menuItem.findUnique.mockResolvedValue({
        id: 'item_1',
        categoryId: 'cat_1',
        restaurantId: 'rest_1',
      });
      prismaMock.menuItem.update.mockResolvedValue({
        id: 'item_1',
        name: 'Updated Burger',
        description: 'Juicy',
        priceUsd: 6.0,
        imageUrl: null,
        isAvailable: true,
        sortOrder: 1,
        categoryId: 'cat_1',
        restaurantId: 'rest_1',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.updateMenuItem('rest_1', 'item_1', {
        name: 'Updated Burger',
        priceUsd: 6.0,
      });
      expect(result.name).toBe('Updated Burger');
      expect(result.priceUsd).toBe(6.0);
      expect(result.priceKhr).toBe(24000);
    });
  });

  describe('deleteMenuItem', () => {
    it('deletes item when owned', async () => {
      prismaMock.menuItem.findUnique.mockResolvedValue({
        id: 'item_1',
        restaurantId: 'rest_1',
      });
      prismaMock.menuItem.delete.mockResolvedValue({});

      const result = await service.deleteMenuItem('rest_1', 'item_1');
      expect(result).toEqual({ success: true });
    });

    it('throws NotFoundException when not owned', async () => {
      prismaMock.menuItem.findUnique.mockResolvedValue({
        id: 'item_1',
        restaurantId: 'other_rest',
      });

      await expect(service.deleteMenuItem('rest_1', 'item_1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPublicMenu', () => {
    it('throws NotFoundException if restaurant slug does not exist', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.getPublicMenu('non-existent')).rejects.toThrow(NotFoundException);
    });

    it('returns public restaurant info and categories with available items, omitting sensitive fields', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue({
        id: 'rest_123',
        name: 'Mekong Table',
        slug: 'mekong-table',
        address: '#12, St. 240, Phnom Penh',
        logoUrl: 'https://cloudinary.com/logo.png',
        defaultCurrency: 'KHR',
        defaultLanguage: 'bilingual',
        menuTemplate: 'modern',
        taxId: 'SECRET-TAX-ID-123',
        invoicePrefix: 'POS',
        ownerId: 'user_owner_id',
        owner: {
          phone: '+855 12 345 678',
        },
        bannerSlides: [
          {
            id: 'b_1',
            imageUrl: 'https://cloudinary.com/banner1.png',
            title: 'Summer Sale',
            subtitle: 'Half off drinks',
            sortOrder: 0,
            isActive: true,
          },
        ],
        categories: [
          {
            id: 'cat_1',
            name: 'Appetizers',
            sortOrder: 0,
            items: [
              {
                id: 'item_1',
                name: 'Spring Rolls',
                description: 'Fresh rolls',
                priceUsd: 3.5,
                imageUrl: 'https://cloudinary.com/item.png',
                isAvailable: true,
                sortOrder: 0,
                categoryId: 'cat_1',
                restaurantId: 'rest_123',
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            ],
          },
        ],
      });

      const result = await service.getPublicMenu('mekong-table');

      expect(prismaMock.restaurant.findUnique).toHaveBeenCalledWith({
        where: { slug: 'mekong-table' },
        include: {
          owner: {
            select: { phone: true },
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

      expect(result.restaurant).toEqual({
        name: 'Mekong Table',
        slug: 'mekong-table',
        address: '#12, St. 240, Phnom Penh',
        phone: '+855 12 345 678',
        phoneNumbers: '',
        facebookUrl: '',
        telegramUrl: '',
        instagramUrl: '',
        lineUrl: '',
        tiktokUrl: '',
        googleMapsUrl: '',
        logoUrl: 'https://cloudinary.com/logo.png',
        defaultCurrency: 'KHR',
        defaultLanguage: 'bilingual',
        menuTemplate: 'modern',
      });

      // Internal fields must not be present
      expect((result.restaurant as any).taxId).toBeUndefined();
      expect((result.restaurant as any).invoicePrefix).toBeUndefined();
      expect((result.restaurant as any).ownerId).toBeUndefined();
      expect((result.restaurant as any).id).toBeUndefined();

      expect(result.banners).toHaveLength(1);
      expect(result.banners[0]).toEqual({
        id: 'b_1',
        imageUrl: 'https://cloudinary.com/banner1.png',
        title: 'Summer Sale',
        subtitle: 'Half off drinks',
        sortOrder: 0,
      });

      expect(result.categories).toHaveLength(1);
      expect(result.categories[0].name).toBe('Appetizers');
      expect(result.categories[0].items).toHaveLength(1);
      expect(result.categories[0].items[0].name).toBe('Spring Rolls');
      expect(result.categories[0].items[0].priceUsd).toBe(3.5);
      expect(result.categories[0].items[0].priceKhr).toBe(14000);
    });
  });
});
