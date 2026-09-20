import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BannerService } from './banner.service.js';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';

describe('BannerService', () => {
  let service: BannerService;
  let prismaMock: any;
  let uploadServiceMock: any;

  beforeEach(() => {
    prismaMock = {
      bannerSlide: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
      },
      $transaction: vi.fn((promises) => Promise.all(promises)),
    };

    uploadServiceMock = {
      deleteImage: vi.fn().mockResolvedValue({ success: true }),
    };

    service = new BannerService(prismaMock, uploadServiceMock);
  });

  describe('getBanners', () => {
    it('returns all banner slides for a restaurant ordered by sortOrder asc', async () => {
      const slides = [
        { id: 'b_1', restaurantId: 'rest_1', sortOrder: 0, title: 'Slide 1' },
        { id: 'b_2', restaurantId: 'rest_1', sortOrder: 1, title: 'Slide 2' },
      ];
      prismaMock.bannerSlide.findMany.mockResolvedValue(slides);

      const result = await service.getBanners('rest_1');
      expect(prismaMock.bannerSlide.findMany).toHaveBeenCalledWith({
        where: { restaurantId: 'rest_1' },
        orderBy: { sortOrder: 'asc' },
      });
      expect(result).toEqual(slides);
    });
  });

  describe('createBanner', () => {
    it('creates a new banner slide', async () => {
      prismaMock.bannerSlide.count.mockResolvedValue(2);
      prismaMock.bannerSlide.create.mockResolvedValue({
        id: 'b_3',
        restaurantId: 'rest_1',
        imageUrl: 'https://example.com/banner.jpg',
        imagePublicId: 'pub_3',
        title: 'Fresh Summer Specials',
        subtitle: '20% off all drinks',
        sortOrder: 2,
        isActive: true,
      });

      const result = await service.createBanner('rest_1', {
        imageUrl: 'https://example.com/banner.jpg',
        imagePublicId: 'pub_3',
        title: 'Fresh Summer Specials',
        subtitle: '20% off all drinks',
      });

      expect(prismaMock.bannerSlide.count).toHaveBeenCalledWith({
        where: { restaurantId: 'rest_1' },
      });
      expect(result.id).toBe('b_3');
      expect(result.sortOrder).toBe(2);
    });

    it('enforces server-side max 8 slides cap', async () => {
      prismaMock.bannerSlide.count.mockResolvedValue(8);

      await expect(
        service.createBanner('rest_1', { imageUrl: 'https://example.com/overflow.jpg' }),
      ).rejects.toThrow(ForbiddenException);
      expect(prismaMock.bannerSlide.create).not.toHaveBeenCalled();
    });

    it('enforces plan maxBannerSlides cap when lower than global max', async () => {
      prismaMock.bannerSlide.count.mockResolvedValue(3);
      prismaMock.restaurant = {
        findUnique: vi.fn().mockResolvedValue({
          id: 'rest_1',
          owner: {
            plan: { name: 'Starter', maxBannerSlides: 3 },
          },
        }),
      };

      await expect(
        service.createBanner('rest_1', { imageUrl: 'https://example.com/overflow.jpg' }),
      ).rejects.toThrow(ForbiddenException);
      expect(prismaMock.bannerSlide.create).not.toHaveBeenCalled();
    });
  });

  describe('updateBanner', () => {
    it('throws NotFoundException if slide does not exist or belong to restaurant', async () => {
      prismaMock.bannerSlide.findUnique.mockResolvedValue({
        id: 'b_1',
        restaurantId: 'other_rest',
      });

      await expect(
        service.updateBanner('rest_1', 'b_1', { title: 'Hacked' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('updates slide fields successfully', async () => {
      prismaMock.bannerSlide.findUnique.mockResolvedValue({
        id: 'b_1',
        restaurantId: 'rest_1',
      });
      prismaMock.bannerSlide.update.mockResolvedValue({
        id: 'b_1',
        title: 'New Title',
        isActive: false,
      });

      const result = await service.updateBanner('rest_1', 'b_1', {
        title: 'New Title',
        isActive: false,
      });

      expect(result.title).toBe('New Title');
      expect(result.isActive).toBe(false);
    });
  });

  describe('reorderBanners', () => {
    it('throws ForbiddenException if one or more ids do not belong to restaurant', async () => {
      prismaMock.bannerSlide.findMany.mockResolvedValue([
        { id: 'b_1' },
        // b_2 is missing / belongs to another restaurant
      ]);

      await expect(
        service.reorderBanners('rest_1', ['b_1', 'b_2']),
      ).rejects.toThrow(ForbiddenException);
    });

    it('updates sortOrder in bulk', async () => {
      prismaMock.bannerSlide.findMany
        .mockResolvedValueOnce([{ id: 'b_1' }, { id: 'b_2' }]) // existing check
        .mockResolvedValueOnce([
          { id: 'b_2', sortOrder: 0 },
          { id: 'b_1', sortOrder: 1 },
        ]); // getBanners call

      prismaMock.bannerSlide.update.mockResolvedValue({});

      const result = await service.reorderBanners('rest_1', ['b_2', 'b_1']);

      expect(prismaMock.$transaction).toHaveBeenCalled();
      expect(result[0].id).toBe('b_2');
      expect(result[1].id).toBe('b_1');
    });
  });

  describe('deleteBanner', () => {
    it('throws NotFoundException if slide does not belong to restaurant', async () => {
      prismaMock.bannerSlide.findUnique.mockResolvedValue(null);

      await expect(service.deleteBanner('rest_1', 'b_999')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('deletes slide and calls uploadService.deleteImage when publicId exists', async () => {
      prismaMock.bannerSlide.findUnique.mockResolvedValue({
        id: 'b_1',
        restaurantId: 'rest_1',
        imagePublicId: 'pub_banner_1',
      });
      prismaMock.bannerSlide.delete.mockResolvedValue({});

      const result = await service.deleteBanner('rest_1', 'b_1');

      expect(prismaMock.bannerSlide.delete).toHaveBeenCalledWith({
        where: { id: 'b_1' },
      });
      expect(uploadServiceMock.deleteImage).toHaveBeenCalledWith('pub_banner_1');
      expect(result).toEqual({ success: true });
    });

    it('deletes slide safely when no imagePublicId is present', async () => {
      prismaMock.bannerSlide.findUnique.mockResolvedValue({
        id: 'b_2',
        restaurantId: 'rest_1',
        imagePublicId: null,
      });
      prismaMock.bannerSlide.delete.mockResolvedValue({});

      const result = await service.deleteBanner('rest_1', 'b_2');

      expect(prismaMock.bannerSlide.delete).toHaveBeenCalledWith({
        where: { id: 'b_2' },
      });
      expect(uploadServiceMock.deleteImage).not.toHaveBeenCalled();
      expect(result).toEqual({ success: true });
    });
  });
});
