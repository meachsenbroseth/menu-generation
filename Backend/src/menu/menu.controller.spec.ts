import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { MenuController } from './menu.controller.js';

describe('MenuController - Access Control', () => {
  let controller: MenuController;
  let menuServiceMock: any;

  beforeEach(() => {
    menuServiceMock = {
      getCategories: vi.fn().mockResolvedValue([]),
      createCategory: vi.fn(),
      reorderCategories: vi.fn(),
      updateCategory: vi.fn(),
      deleteCategory: vi.fn(),
      createMenuItem: vi.fn(),
      updateMenuItem: vi.fn(),
      updateMenuItemStock: vi.fn(),
      deleteMenuItem: vi.fn(),
    };

    controller = new MenuController(menuServiceMock);
  });

  it('rejects ADMIN role users with ForbiddenException', async () => {
    const req = {
      user: {
        id: 'admin-1',
        role: 'ADMIN',
        restaurantId: 'rest-1',
      },
    } as any;

    await expect(controller.getCategories(req)).rejects.toThrow(ForbiddenException);
    await expect(controller.getCategories(req)).rejects.toThrow(
      'Admin users cannot access restaurant features.',
    );
    expect(menuServiceMock.getCategories).not.toHaveBeenCalled();
  });

  it('rejects users without a restaurantId with ForbiddenException', async () => {
    const req = {
      user: {
        id: 'user-1',
        role: 'USER',
        restaurantId: null,
      },
    } as any;

    await expect(controller.getCategories(req)).rejects.toThrow(ForbiddenException);
    await expect(controller.getCategories(req)).rejects.toThrow(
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

    const result = await controller.getCategories(req);
    expect(menuServiceMock.getCategories).toHaveBeenCalledWith('rest-123');
    expect(result).toEqual([]);
  });

  it('delegates category reorder with the authenticated restaurant scope', async () => {
    menuServiceMock.reorderCategories.mockResolvedValue([]);
    const req = {
      user: { id: 'user-1', role: 'USER', restaurantId: 'rest-123' },
    } as any;

    await controller.reorderCategories(req, { ids: ['cat-2', 'cat-1'] });

    expect(menuServiceMock.reorderCategories).toHaveBeenCalledWith('rest-123', [
      'cat-2',
      'cat-1',
    ]);
  });

  it('delegates stock updates using the owner restaurant scope', async () => {
    menuServiceMock.updateMenuItemStock.mockResolvedValue({
      id: 'item-1',
      inStock: false,
    });
    const req = {
      user: {
        id: 'user-1',
        role: 'USER',
        restaurantId: 'rest-123',
      },
    } as any;

    const result = await controller.updateMenuItemStock(req, 'item-1', {
      inStock: false,
    });

    expect(menuServiceMock.updateMenuItemStock).toHaveBeenCalledWith(
      'rest-123',
      'item-1',
      { inStock: false },
    );
    expect(result).toEqual({ id: 'item-1', inStock: false });
  });
});
