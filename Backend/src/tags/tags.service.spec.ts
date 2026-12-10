import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { TagsService } from './tags.service.js';

describe('TagsService', () => {
  let service: TagsService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      tag: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };

    service = new TagsService(prismaMock);
  });

  describe('getTags', () => {
    it('returns tags for the restaurant with item counts', async () => {
      prismaMock.tag.findMany.mockResolvedValue([
        {
          id: 'tag_1',
          name: 'Spicy',
          nameKm: 'ហឹរ',
          color: '#DC2626',
          restaurantId: 'rest_1',
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { menuItems: 3 },
        },
      ]);

      const result = await service.getTags('rest_1');

      expect(prismaMock.tag.findMany).toHaveBeenCalledWith({
        where: { restaurantId: 'rest_1' },
        orderBy: { name: 'asc' },
        include: { _count: { select: { menuItems: true } } },
      });
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 'tag_1',
        name: 'Spicy',
        nameKm: 'ហឹរ',
        color: '#DC2626',
        itemCount: 3,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });
  });

  describe('createTag', () => {
    it('normalizes name and optional fields before creating', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null);
      prismaMock.tag.create.mockResolvedValue({
        id: 'tag_1',
        name: 'Vegetarian',
        nameKm: 'បួស',
        color: null,
        restaurantId: 'rest_1',
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: { menuItems: 0 },
      });

      const result = await service.createTag('rest_1', {
        name: '  Vegetarian  ',
        nameKm: '  បួស  ',
      });

      expect(prismaMock.tag.create).toHaveBeenCalledWith({
        data: {
          name: 'Vegetarian',
          nameKm: 'បួស',
          color: null,
          restaurantId: 'rest_1',
        },
        include: { _count: { select: { menuItems: true } } },
      });
      expect(result.itemCount).toBe(0);
    });

    it('rejects blank names after trimming', async () => {
      await expect(service.createTag('rest_1', { name: '   ' })).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaMock.tag.create).not.toHaveBeenCalled();
    });

    it('rejects duplicate names case-insensitively within the same restaurant', async () => {
      prismaMock.tag.findFirst.mockResolvedValue({ id: 'tag_existing' });

      await expect(service.createTag('rest_1', { name: 'spicy' })).rejects.toThrow(
        ConflictException,
      );
      expect(prismaMock.tag.create).not.toHaveBeenCalled();
    });

    it('maps a database unique violation to ConflictException', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null);
      prismaMock.tag.create.mockRejectedValue({ code: 'P2002' });

      await expect(service.createTag('rest_1', { name: 'Spicy' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('updateTag', () => {
    it('throws NotFoundException when the tag belongs to another restaurant', async () => {
      prismaMock.tag.findUnique.mockResolvedValue({
        id: 'tag_1',
        name: 'Spicy',
        restaurantId: 'other_rest',
      });

      await expect(
        service.updateTag('rest_1', 'tag_1', { name: 'Hot' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects renaming to an existing tag name', async () => {
      prismaMock.tag.findUnique.mockResolvedValue({
        id: 'tag_1',
        name: 'Spicy',
        restaurantId: 'rest_1',
      });
      prismaMock.tag.findFirst.mockResolvedValue({ id: 'tag_2' });

      await expect(
        service.updateTag('rest_1', 'tag_1', { name: 'Hot' }),
      ).rejects.toThrow(ConflictException);
    });

    it('allows keeping the same name and clears nullable fields', async () => {
      prismaMock.tag.findUnique.mockResolvedValue({
        id: 'tag_1',
        name: 'Spicy',
        restaurantId: 'rest_1',
      });
      prismaMock.tag.update.mockResolvedValue({
        id: 'tag_1',
        name: 'Spicy',
        nameKm: null,
        color: null,
        restaurantId: 'rest_1',
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: { menuItems: 2 },
      });

      const result = await service.updateTag('rest_1', 'tag_1', {
        name: 'Spicy',
        nameKm: null,
        color: null,
      });

      expect(prismaMock.tag.findFirst).not.toHaveBeenCalled();
      expect(prismaMock.tag.update).toHaveBeenCalledWith({
        where: { id: 'tag_1' },
        data: { name: 'Spicy', nameKm: null, color: null },
        include: { _count: { select: { menuItems: true } } },
      });
      expect(result.nameKm).toBeNull();
      expect(result.color).toBeNull();
    });
  });

  describe('deleteTag', () => {
    it('deletes an owned tag', async () => {
      prismaMock.tag.findUnique.mockResolvedValue({
        id: 'tag_1',
        restaurantId: 'rest_1',
      });
      prismaMock.tag.delete.mockResolvedValue({});

      await expect(service.deleteTag('rest_1', 'tag_1')).resolves.toEqual({ success: true });
      expect(prismaMock.tag.delete).toHaveBeenCalledWith({ where: { id: 'tag_1' } });
    });

    it('throws NotFoundException for a tag owned by another restaurant', async () => {
      prismaMock.tag.findUnique.mockResolvedValue({
        id: 'tag_1',
        restaurantId: 'other_rest',
      });

      await expect(service.deleteTag('rest_1', 'tag_1')).rejects.toThrow(NotFoundException);
      expect(prismaMock.tag.delete).not.toHaveBeenCalled();
    });
  });
});
