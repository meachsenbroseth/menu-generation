import {
  Injectable,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { SitemapService } from '../sitemap/sitemap.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateSettingsDto } from './dto/update-settings.dto.js';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly sitemapService?: SitemapService,
  ) {}

  // ─── getAccount ─────────────────────────────────────────────────────────────
  async getAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        restaurant: true,
        plan: true,
      },
    });
    if (!user) throw new NotFoundException('User not found.');

    const restaurant = user.restaurant;

    const userDto = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? '',
      avatar: user.avatar ?? '',
      restaurantId: user.restaurantId,
      restaurantName: restaurant?.name ?? null,
      restaurantSlug: restaurant?.slug ?? null,
      plan: user.plan?.name ?? 'Starter',
      planPrice: user.plan ? Number(user.plan.price) : 0,
      maxMenuItems: user.plan?.maxMenuItems ?? 20,
      maxBannerSlides: user.plan?.maxBannerSlides ?? 3,
      hasInvoicing: user.plan?.hasInvoicing ?? false,
    };

    const restaurantDto = restaurant
      ? {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
          address: restaurant.address ?? '',
          logoUrl: restaurant.logoUrl ?? '',
          defaultCurrency: restaurant.defaultCurrency ?? 'KHR',
          defaultLanguage: restaurant.defaultLanguage ?? 'bilingual',
          roundingMode: restaurant.roundingMode ?? '100',
          taxId: restaurant.taxId ?? '',
          invoicePrefix: restaurant.invoicePrefix ?? 'POS',
          menuTemplate: restaurant.menuTemplate ?? 'classic',
          facebookUrl: restaurant.facebookUrl ?? '',
          telegramUrl: restaurant.telegramUrl ?? '',
          instagramUrl: restaurant.instagramUrl ?? '',
          lineUrl: restaurant.lineUrl ?? '',
          tiktokUrl: restaurant.tiktokUrl ?? '',
          googleMapsUrl: restaurant.googleMapsUrl ?? '',
          phoneNumbers: restaurant.phoneNumbers ?? '',
        }
      : null;

    const planDto = user.plan
      ? {
          id: user.plan.id,
          name: user.plan.name,
          price: Number(user.plan.price),
          maxMenuItems: user.plan.maxMenuItems,
          maxBannerSlides: user.plan.maxBannerSlides,
          hasInvoicing: user.plan.hasInvoicing ?? false,
        }
      : {
          id: '',
          name: 'Starter',
          price: 0,
          maxMenuItems: 20,
          maxBannerSlides: 3,
          hasInvoicing: false,
        };

    return {
      user: userDto,
      restaurant: restaurantDto,
      plan: planDto,
      // Merged flat properties for convenience
      name: user.name,
      email: user.email,
      phone: user.phone ?? '',
      avatar: user.avatar ?? '',
      restaurantName: restaurant?.name ?? '',
      restaurantSlug: restaurant?.slug ?? '',
      address: restaurant?.address ?? '',
      logoUrl: restaurant?.logoUrl ?? '',
      defaultCurrency: restaurant?.defaultCurrency ?? 'KHR',
      defaultLanguage: restaurant?.defaultLanguage ?? 'bilingual',
      roundingMode: restaurant?.roundingMode ?? '100',
      taxId: restaurant?.taxId ?? '',
      invoicePrefix: restaurant?.invoicePrefix ?? 'POS',
      menuTemplate: restaurant?.menuTemplate ?? 'classic',
      facebookUrl: restaurant?.facebookUrl ?? '',
      telegramUrl: restaurant?.telegramUrl ?? '',
      instagramUrl: restaurant?.instagramUrl ?? '',
      lineUrl: restaurant?.lineUrl ?? '',
      tiktokUrl: restaurant?.tiktokUrl ?? '',
      googleMapsUrl: restaurant?.googleMapsUrl ?? '',
      phoneNumbers: restaurant?.phoneNumbers ?? '',
    };
  }

  // ─── checkSlugAvailability ─────────────────────────────────────────────────
  async checkSlugAvailability(
    userId: string,
    rawSlug?: string,
  ): Promise<{ available: boolean; reason?: string }> {
    const slug = typeof rawSlug === 'string' ? rawSlug.trim() : '';

    if (!slug) {
      return {
        available: false,
        reason: 'Slug cannot be empty.',
      };
    }

    const SLUG_REGEX = /^[a-z0-9-]+$/;
    if (!SLUG_REGEX.test(slug)) {
      return {
        available: false,
        reason: 'Slug can only contain lowercase letters, numbers, and hyphens.',
      };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { restaurant: true },
    });
    if (!user) throw new NotFoundException('User not found.');

    // If the slug belongs to the user's current restaurant, report available
    if (user.restaurant && user.restaurant.slug === slug) {
      return { available: true };
    }

    const existing = await this.prisma.restaurant.findFirst({
      where: {
        slug,
        ...(user.restaurantId ? { id: { not: user.restaurantId } } : {}),
      },
    });

    if (existing) {
      return {
        available: false,
        reason: 'This menu URL is already taken. Please choose another.',
      };
    }

    return { available: true };
  }

  // ─── updateProfile ──────────────────────────────────────────────────────────
  async updateProfile(userId: string, data: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { restaurant: true },
    });
    if (!user) throw new NotFoundException('User not found.');

    if (data.email && data.email !== user.email) {
      const existing = await this.prisma.user.findUnique({
        where: { email: data.email },
      });
      if (existing) {
        throw new ConflictException('Email already in use.');
      }
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.avatar !== undefined ? { avatar: data.avatar } : {}),
      },
    });

    let restaurantName = user.restaurant?.name ?? null;
    let restaurantSlug = user.restaurant?.slug ?? null;

    if (data.restaurantName && user.restaurantId) {
      const updatedRestaurant = await this.prisma.restaurant.update({
        where: { id: user.restaurantId },
        data: { name: data.restaurantName },
      });
      restaurantName = updatedRestaurant.name;
      restaurantSlug = updatedRestaurant.slug;
      this.sitemapService?.invalidateCache();
    }

    return {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      phone: updatedUser.phone ?? '',
      avatar: updatedUser.avatar ?? '',
      restaurantId: updatedUser.restaurantId,
      restaurantName,
      restaurantSlug,
    };
  }

  // ─── updateSettings ─────────────────────────────────────────────────────────
  async updateSettings(userId: string, data: UpdateSettingsDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { restaurant: true },
    });
    if (!user) throw new NotFoundException('User not found.');

    if (!user.restaurantId || !user.restaurant) {
      throw new NotFoundException('No restaurant associated with this user.');
    }

    const targetSlug = data.restaurantSlug ?? data.slug;
    if (targetSlug && targetSlug !== user.restaurant.slug) {
      const existing = await this.prisma.restaurant.findFirst({
        where: {
          slug: targetSlug,
          id: { not: user.restaurantId },
        },
      });
      if (existing) {
        throw new ConflictException(
          'This menu URL is already taken. Please choose another.',
        );
      }
    }

    if (data.phone !== undefined) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { phone: data.phone },
      });
    }

    const currency = data.defaultCurrency ?? data.currency;
    const language = data.defaultLanguage ?? data.language;

    try {
      const updatedRestaurant = await this.prisma.restaurant.update({
        where: { id: user.restaurantId },
        data: {
          ...(data.restaurantName !== undefined ? { name: data.restaurantName } : {}),
          ...(targetSlug !== undefined ? { slug: targetSlug } : {}),
          ...(data.address !== undefined ? { address: data.address } : {}),
          ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
          ...(currency !== undefined ? { defaultCurrency: currency } : {}),
          ...(language !== undefined ? { defaultLanguage: language } : {}),
          ...(data.roundingMode !== undefined ? { roundingMode: data.roundingMode } : {}),
          ...(data.taxId !== undefined ? { taxId: data.taxId } : {}),
          ...(data.invoicePrefix !== undefined ? { invoicePrefix: data.invoicePrefix } : {}),
          ...(data.menuTemplate !== undefined ? { menuTemplate: data.menuTemplate } : {}),
          ...(data.facebookUrl !== undefined ? { facebookUrl: data.facebookUrl } : {}),
          ...(data.telegramUrl !== undefined ? { telegramUrl: data.telegramUrl } : {}),
          ...(data.instagramUrl !== undefined ? { instagramUrl: data.instagramUrl } : {}),
          ...(data.lineUrl !== undefined ? { lineUrl: data.lineUrl } : {}),
          ...(data.tiktokUrl !== undefined ? { tiktokUrl: data.tiktokUrl } : {}),
          ...(data.googleMapsUrl !== undefined ? { googleMapsUrl: data.googleMapsUrl } : {}),
          ...(data.phoneNumbers !== undefined ? { phoneNumbers: data.phoneNumbers } : {}),
        },
      });

      this.sitemapService?.invalidateCache();

      return {
        restaurant: {
          id: updatedRestaurant.id,
          name: updatedRestaurant.name,
          slug: updatedRestaurant.slug,
          address: updatedRestaurant.address ?? '',
          logoUrl: updatedRestaurant.logoUrl ?? '',
          defaultCurrency: updatedRestaurant.defaultCurrency,
          defaultLanguage: updatedRestaurant.defaultLanguage,
          roundingMode: updatedRestaurant.roundingMode,
          taxId: updatedRestaurant.taxId ?? '',
          invoicePrefix: updatedRestaurant.invoicePrefix,
          menuTemplate: updatedRestaurant.menuTemplate,
          facebookUrl: updatedRestaurant.facebookUrl ?? '',
          telegramUrl: updatedRestaurant.telegramUrl ?? '',
          instagramUrl: updatedRestaurant.instagramUrl ?? '',
          lineUrl: updatedRestaurant.lineUrl ?? '',
          tiktokUrl: updatedRestaurant.tiktokUrl ?? '',
          googleMapsUrl: updatedRestaurant.googleMapsUrl ?? '',
          phoneNumbers: updatedRestaurant.phoneNumbers ?? '',
        },
      };
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new ConflictException(
          'This menu URL is already taken. Please choose another.',
        );
      }
      throw err;
    }
  }

  // ─── updatePassword ─────────────────────────────────────────────────────────
  async updatePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new NotFoundException('User not found.');

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    if (newPassword.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long.');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    // Revoke all refresh tokens on password change
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: 'Password updated successfully.' };
  }

  // ─── deleteAccount ──────────────────────────────────────────────────────────
  async deleteAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new NotFoundException('User not found.');

    // Cascade deletion handles Restaurant, RefreshTokens, PasswordResetTokens
    await this.prisma.user.delete({
      where: { id: userId },
    });

    return { message: 'Account deleted successfully.' };
  }
}
