import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTagDto } from './dto/create-tag.dto.js';
import { UpdateTagDto } from './dto/update-tag.dto.js';

@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  private serializeTag(tag: any) {
    return {
      id: tag.id,
      name: tag.name,
      nameKm: tag.nameKm ?? null,
      color: tag.color ?? null,
      itemCount: tag._count?.menuItems ?? 0,
      createdAt: tag.createdAt,
      updatedAt: tag.updatedAt,
    };
  }

  async getTags(restaurantId: string) {
    const tags = await this.prisma.tag.findMany({
      where: { restaurantId },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { menuItems: true },
        },
      },
    });

    return tags.map((tag) => this.serializeTag(tag));
  }

  async createTag(restaurantId: string, dto: CreateTagDto) {
    const name = dto.name.trim();

    if (!name) {
      throw new BadRequestException('Tag name is required.');
    }

    const existing = await this.prisma.tag.findFirst({
      where: {
        restaurantId,
        name: { equals: name, mode: 'insensitive' },
      },
    });

    if (existing) {
      throw new ConflictException('A tag with this name already exists.');
    }

    try {
      const tag = await this.prisma.tag.create({
        data: {
          name,
          nameKm: dto.nameKm?.trim() || null,
          color: dto.color ?? null,
          restaurantId,
        },
        include: {
          _count: {
            select: { menuItems: true },
          },
        },
      });

      return this.serializeTag(tag);
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new ConflictException('A tag with this name already exists.');
      }
      throw err;
    }
  }

  async updateTag(restaurantId: string, id: string, dto: UpdateTagDto) {
    const tag = await this.prisma.tag.findUnique({ where: { id } });

    if (!tag || tag.restaurantId !== restaurantId) {
      throw new NotFoundException('Tag not found.');
    }

    const name = dto.name !== undefined ? dto.name.trim() : undefined;

    if (dto.name !== undefined && !name) {
      throw new BadRequestException('Tag name is required.');
    }

    if (name && name.toLowerCase() !== tag.name.toLowerCase()) {
      const duplicate = await this.prisma.tag.findFirst({
        where: {
          restaurantId,
          id: { not: id },
          name: { equals: name, mode: 'insensitive' },
        },
      });

      if (duplicate) {
        throw new ConflictException('A tag with this name already exists.');
      }
    }

    try {
      const updated = await this.prisma.tag.update({
        where: { id },
        data: {
          ...(name !== undefined && { name }),
          ...(dto.nameKm !== undefined && { nameKm: dto.nameKm?.trim() || null }),
          ...(dto.color !== undefined && { color: dto.color || null }),
        },
        include: {
          _count: {
            select: { menuItems: true },
          },
        },
      });

      return this.serializeTag(updated);
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new ConflictException('A tag with this name already exists.');
      }
      throw err;
    }
  }

  async deleteTag(restaurantId: string, id: string) {
    const tag = await this.prisma.tag.findUnique({ where: { id } });

    if (!tag || tag.restaurantId !== restaurantId) {
      throw new NotFoundException('Tag not found.');
    }

    await this.prisma.tag.delete({ where: { id } });

    return { success: true };
  }
}
