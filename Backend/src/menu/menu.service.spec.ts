import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MenuService } from './menu.service.js';
import { NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';

describe('MenuService', () => {
  let service: MenuService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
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
        service.updateCategory('rest_1', 'cat_1', { name: 'New Name' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('updates category successfully', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_1',
        restaurantId: 'rest_1',
      });
      prismaMock.category.update.mockResolvedValue({
        id: 'cat_1',
        name: 'Updated Name',
        sortOrder: 2,
        restaurantId: 'rest_1',
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      });

      const result = await service.updateCategory('rest_1', 'cat_1', {
        name: 'Updated Name',
        sortOrder: 2,
      });
      expect(result.name).toBe('Updated Name');
      expect(result.sortOrder).toBe(2);
    });
  });

  describe('deleteCategory', () => {
    it('throws NotFoundException if category not found or not owned', async () => {
      prismaMock.category.findUnique.mockResolvedValue(null);
      await expect(service.deleteCategory('rest_1', 'non_existent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('deletes category successfully', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_1',
        restaurantId: 'rest_1',
      });
      prismaMock.category.delete.mockResolvedValue({});

      const result = await service.deleteCategory('rest_1', 'cat_1');
      expect(result).toEqual({ success: true });
    });
  });

  describe('createMenuItem', () => {
    it('throws BadRequestException if category does not belong to caller restaurant', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_other',
        restaurantId: 'other_rest',
      });

      await expect(
        service.createMenuItem('rest_1', {
          name: 'Burger',
          priceUsd: 5.5,
          categoryId: 'cat_other',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates menu item successfully', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat_1',
        restaurantId: 'rest_1',
      });
      prismaMock.menuItem.create.mockResolvedValue({
        id: 'item_1',
        name: 'Burger',
        description: 'Tasty',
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
        description: 'Tasty',
        priceUsd: 5.5,
        categoryId: 'cat_1',
      });

      expect(result.name).toBe('Burger');
      expect(result.priceUsd).toBe(5.5);
      expect(result.priceKhr).toBe(22000);
      expect(result.category).toBe('cat_1');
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
});
