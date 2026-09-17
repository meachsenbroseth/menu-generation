import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { BannerController } from './banner.controller.js';

describe('BannerController - Access Control', () => {
  let controller: BannerController;
  let bannerServiceMock: any;

  beforeEach(() => {
    bannerServiceMock = {
      getBanners: vi.fn().mockResolvedValue([]),
      createBanner: vi.fn(),
      reorderBanners: vi.fn(),
      updateBanner: vi.fn(),
      deleteBanner: vi.fn(),
    };

    controller = new BannerController(bannerServiceMock);
  });

  it('rejects ADMIN role users with ForbiddenException', async () => {
    const req = {
      user: {
        id: 'admin-1',
        role: 'ADMIN',
        restaurantId: 'rest-1',
      },
    } as any;

    await expect(controller.getBanners(req)).rejects.toThrow(ForbiddenException);
    await expect(controller.getBanners(req)).rejects.toThrow(
      'Admin users cannot access restaurant features.',
    );
    expect(bannerServiceMock.getBanners).not.toHaveBeenCalled();
  });

  it('rejects users without a restaurantId with ForbiddenException', async () => {
    const req = {
      user: {
        id: 'user-1',
        role: 'USER',
        restaurantId: null,
      },
    } as any;

    await expect(controller.getBanners(req)).rejects.toThrow(ForbiddenException);
    await expect(controller.getBanners(req)).rejects.toThrow(
      'No restaurant associated with this user.',
    );
  });

  it('allows USER role with valid restaurantId', async () => {
    const req = {
      user: {
        id: 'user-1',
        role: 'USER',
        restaurantId: 'rest-123',
      },
    } as any;

    const result = await controller.getBanners(req);
    expect(bannerServiceMock.getBanners).toHaveBeenCalledWith('rest-123');
    expect(result).toEqual([]);
  });
});
