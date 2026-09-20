import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UploadService } from '../upload/upload.service.js';
import { CreateBannerDto } from './dto/create-banner.dto.js';
import { UpdateBannerDto } from './dto/update-banner.dto.js';

const MAX_BANNER_SLIDES = 8;

@Injectable()
export class BannerService {
  private readonly logger = new Logger(BannerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  async getBanners(restaurantId: string) {
    return this.prisma.bannerSlide.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createBanner(restaurantId: string, dto: CreateBannerDto) {
    const count = await this.prisma.bannerSlide.count({
      where: { restaurantId },
    });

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
    const maxAllowed = restaurant?.owner?.plan?.maxBannerSlides ?? MAX_BANNER_SLIDES;

    if (maxAllowed !== -1 && count >= maxAllowed) {
      throw new ForbiddenException(
        `Banner slide limit reached for your plan (${planName}: ${maxAllowed}). Upgrade to add more.`,
      );
    }

    const sortOrder = dto.sortOrder !== undefined ? dto.sortOrder : count;

    return this.prisma.bannerSlide.create({
      data: {
        restaurantId,
        imageUrl: dto.imageUrl.trim(),
        imagePublicId: dto.imagePublicId ? dto.imagePublicId.trim() : null,
        title: dto.title !== undefined ? dto.title.trim() : null,
        subtitle: dto.subtitle !== undefined ? dto.subtitle.trim() : null,
        sortOrder,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });
  }

  async updateBanner(restaurantId: string, id: string, dto: UpdateBannerDto) {
    const slide = await this.prisma.bannerSlide.findUnique({
      where: { id },
    });

    if (!slide || slide.restaurantId !== restaurantId) {
      throw new NotFoundException('Banner slide not found.');
    }

    return this.prisma.bannerSlide.update({
      where: { id },
      data: {
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl.trim() }),
        ...(dto.imagePublicId !== undefined && { imagePublicId: dto.imagePublicId.trim() }),
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.subtitle !== undefined && { subtitle: dto.subtitle.trim() }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }

  async reorderBanners(restaurantId: string, ids: string[]) {
    // Explicitly fetch and verify ownership before running transaction
    const existing = await this.prisma.bannerSlide.findMany({
      where: {
        restaurantId,
        id: { in: ids },
      },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      throw new ForbiddenException(
        'One or more banner slides do not belong to your restaurant.',
      );
    }

    // Form A — array of update operations passed directly to $transaction
    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.bannerSlide.update({
          where: { id },
          data: { sortOrder: index },
        }),
      ),
    );

    return this.getBanners(restaurantId);
  }

  async deleteBanner(restaurantId: string, id: string) {
    const slide = await this.prisma.bannerSlide.findUnique({
      where: { id },
    });

    if (!slide || slide.restaurantId !== restaurantId) {
      throw new NotFoundException('Banner slide not found.');
    }

    await this.prisma.bannerSlide.delete({
      where: { id },
    });

    if (slide.imagePublicId) {
      try {
        await this.uploadService.deleteImage(slide.imagePublicId);
      } catch (err) {
        this.logger.warn(`Failed to clean up Cloudinary image ${slide.imagePublicId}: ${err}`);
      }
    }

    return { success: true };
  }
}
