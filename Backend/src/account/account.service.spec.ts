import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AccountService } from './account.service.js';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('AccountService - Slug Uniqueness & Availability', () => {
  let service: AccountService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      restaurant: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        update: vi.fn(),
      },
    };

    service = new AccountService(prismaMock);
  });

  describe('checkSlugAvailability', () => {
    it('returns available: false if slug is empty or whitespace', async () => {
      const result1 = await service.checkSlugAvailability('user-1', '');
      expect(result1).toEqual({
        available: false,
        reason: 'Slug cannot be empty.',
      });

      const result2 = await service.checkSlugAvailability('user-1', '   ');
      expect(result2).toEqual({
        available: false,
        reason: 'Slug cannot be empty.',
      });

      const result3 = await service.checkSlugAvailability('user-1', undefined);
      expect(result3).toEqual({
        available: false,
        reason: 'Slug cannot be empty.',
      });
    });

    it('returns available: false if slug has invalid characters', async () => {
      const result1 = await service.checkSlugAvailability('user-1', 'Invalid Slug');
      expect(result1).toEqual({
        available: false,
        reason: 'Slug can only contain lowercase letters, numbers, and hyphens.',
      });

      const result2 = await service.checkSlugAvailability('user-1', 'slug_with_underscore');
      expect(result2).toEqual({
        available: false,
        reason: 'Slug can only contain lowercase letters, numbers, and hyphens.',
      });

      const result3 = await service.checkSlugAvailability('user-1', 'slug$special');
      expect(result3).toEqual({
        available: false,
        reason: 'Slug can only contain lowercase letters, numbers, and hyphens.',
      });
    });

    it('throws NotFoundException if user is not found', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        service.checkSlugAvailability('non-existent', 'valid-slug'),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns available: true when checking user own current restaurant slug without querying other restaurants', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        restaurantId: 'rest-1',
        restaurant: {
          id: 'rest-1',
          slug: 'my-bistro',
        },
      });

      const result = await service.checkSlugAvailability('user-1', 'my-bistro');
      expect(result).toEqual({ available: true });
      expect(prismaMock.restaurant.findFirst).not.toHaveBeenCalled();
    });

    it('returns available: false with clear reason if another restaurant already uses the slug', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        restaurantId: 'rest-1',
        restaurant: {
          id: 'rest-1',
          slug: 'my-bistro',
        },
      });

      prismaMock.restaurant.findFirst.mockResolvedValue({
        id: 'rest-2',
        slug: 'taken-slug',
      });

      const result = await service.checkSlugAvailability('user-1', 'taken-slug');
      expect(prismaMock.restaurant.findFirst).toHaveBeenCalledWith({
        where: {
          slug: 'taken-slug',
          id: { not: 'rest-1' },
        },
      });
      expect(result).toEqual({
        available: false,
        reason: 'This menu URL is already taken. Please choose another.',
      });
    });

    it('returns available: true if slug is not taken by any other restaurant', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        restaurantId: 'rest-1',
        restaurant: {
          id: 'rest-1',
          slug: 'my-bistro',
        },
      });

      prismaMock.restaurant.findFirst.mockResolvedValue(null);

      const result = await service.checkSlugAvailability('user-1', 'brand-new-slug');
      expect(prismaMock.restaurant.findFirst).toHaveBeenCalledWith({
        where: {
          slug: 'brand-new-slug',
          id: { not: 'rest-1' },
        },
      });
      expect(result).toEqual({ available: true });
    });
  });

  describe('updateSettings', () => {
    const mockUser = {
      id: 'user-1',
      restaurantId: 'rest-1',
      restaurant: {
        id: 'rest-1',
        name: 'Original Bistro',
        slug: 'original-slug',
      },
    };

    it('allows updating settings when slug is unchanged', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      prismaMock.restaurant.update.mockResolvedValue({
        ...mockUser.restaurant,
        name: 'Updated Name',
        address: '',
        logoUrl: '',
        defaultCurrency: 'KHR',
        defaultLanguage: 'bilingual',
        roundingMode: '100',
        taxId: '',
        invoicePrefix: 'POS',
        menuTemplate: 'classic',
      });

      const result = await service.updateSettings('user-1', {
        restaurantName: 'Updated Name',
        restaurantSlug: 'original-slug',
      });

      expect(prismaMock.restaurant.findFirst).not.toHaveBeenCalled();
      expect(result.restaurant.name).toBe('Updated Name');
    });

    it('throws ConflictException with clear message when slug is taken by another restaurant', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      prismaMock.restaurant.findFirst.mockResolvedValue({
        id: 'rest-99',
        slug: 'taken-slug',
      });

      await expect(
        service.updateSettings('user-1', {
          restaurantSlug: 'taken-slug',
        }),
      ).rejects.toThrow(
        new ConflictException('This menu URL is already taken. Please choose another.'),
      );

      expect(prismaMock.restaurant.update).not.toHaveBeenCalled();
    });

    it('catches Prisma P2002 error during update and throws ConflictException with clear message', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      prismaMock.restaurant.findFirst.mockResolvedValue(null);

      const p2002Error: any = new Error('Unique constraint failed');
      p2002Error.code = 'P2002';
      prismaMock.restaurant.update.mockRejectedValue(p2002Error);

      await expect(
        service.updateSettings('user-1', {
          restaurantSlug: 'race-condition-slug',
        }),
      ).rejects.toThrow(
        new ConflictException('This menu URL is already taken. Please choose another.'),
      );
    });

    it('updates restaurant and returns updated data when slug is available and valid', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      prismaMock.restaurant.findFirst.mockResolvedValue(null);
      prismaMock.restaurant.update.mockResolvedValue({
        id: 'rest-1',
        name: 'Original Bistro',
        slug: 'brand-new-slug',
        address: 'St 123',
        logoUrl: 'https://logo.com',
        defaultCurrency: 'USD',
        defaultLanguage: 'en',
        roundingMode: 'none',
        taxId: '1234',
        invoicePrefix: 'INV',
        menuTemplate: 'card-grid',
      });

      const result = await service.updateSettings('user-1', {
        restaurantSlug: 'brand-new-slug',
        defaultCurrency: 'USD',
      });

      expect(prismaMock.restaurant.findFirst).toHaveBeenCalledWith({
        where: {
          slug: 'brand-new-slug',
          id: { not: 'rest-1' },
        },
      });
      expect(result.restaurant.slug).toBe('brand-new-slug');
      expect(result.restaurant.defaultCurrency).toBe('USD');
    });
  });
});
