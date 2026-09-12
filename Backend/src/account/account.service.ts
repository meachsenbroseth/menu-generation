import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateSettingsDto } from './dto/update-settings.dto.js';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── getAccount ─────────────────────────────────────────────────────────────
  async getAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { restaurant: true },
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
    };

    const restaurantDto = restaurant
      ? {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
          address: restaurant.address ?? '',
          logoUrl: restaurant.logoUrl ?? '',
          defaultCurrency: restaurant.defaultCurrency ?? 'KHR',
          vatRate: restaurant.vatRate ?? 10,
          defaultLanguage: restaurant.defaultLanguage ?? 'bilingual',
          roundingMode: restaurant.roundingMode ?? '100',
          taxId: restaurant.taxId ?? '',
          invoicePrefix: restaurant.invoicePrefix ?? 'POS',
        }
      : null;

    return {
      user: userDto,
      restaurant: restaurantDto,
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
      vatRate: restaurant?.vatRate ?? 10,
      defaultLanguage: restaurant?.defaultLanguage ?? 'bilingual',
      roundingMode: restaurant?.roundingMode ?? '100',
      taxId: restaurant?.taxId ?? '',
      invoicePrefix: restaurant?.invoicePrefix ?? 'POS',
    };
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
      const existing = await this.prisma.restaurant.findUnique({
        where: { slug: targetSlug },
      });
      if (existing && existing.id !== user.restaurantId) {
        throw new ConflictException('Restaurant slug is already in use.');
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

    const updatedRestaurant = await this.prisma.restaurant.update({
      where: { id: user.restaurantId },
      data: {
        ...(data.restaurantName !== undefined ? { name: data.restaurantName } : {}),
        ...(targetSlug !== undefined ? { slug: targetSlug } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
        ...(currency !== undefined ? { defaultCurrency: currency } : {}),
        ...(data.vatRate !== undefined ? { vatRate: data.vatRate } : {}),
        ...(language !== undefined ? { defaultLanguage: language } : {}),
        ...(data.roundingMode !== undefined ? { roundingMode: data.roundingMode } : {}),
        ...(data.taxId !== undefined ? { taxId: data.taxId } : {}),
        ...(data.invoicePrefix !== undefined ? { invoicePrefix: data.invoicePrefix } : {}),
      },
    });

    return {
      restaurant: {
        id: updatedRestaurant.id,
        name: updatedRestaurant.name,
        slug: updatedRestaurant.slug,
        address: updatedRestaurant.address ?? '',
        logoUrl: updatedRestaurant.logoUrl ?? '',
        defaultCurrency: updatedRestaurant.defaultCurrency,
        vatRate: updatedRestaurant.vatRate,
        defaultLanguage: updatedRestaurant.defaultLanguage,
        roundingMode: updatedRestaurant.roundingMode,
        taxId: updatedRestaurant.taxId ?? '',
        invoicePrefix: updatedRestaurant.invoicePrefix,
      },
    };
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

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new BadRequestException('Current password is incorrect.');
    }

    if (newPassword.length < 8) {
      throw new BadRequestException('New password must be at least 8 characters.');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    await this.prisma.client.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash },
      });
      // Revoke all RefreshToken rows for this user (force re-login on other devices)
      await tx.refreshToken.deleteMany({
        where: { userId },
      });
    });

    return { message: 'Password updated successfully.' };
  }

  // ─── deleteAccount ──────────────────────────────────────────────────────────
  async deleteAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new NotFoundException('User not found.');

    await this.prisma.client.$transaction(async (tx) => {
      await tx.refreshToken.deleteMany({ where: { userId } });
      await tx.passwordResetToken.deleteMany({ where: { userId } });

      if (user.restaurantId) {
        await tx.user.updateMany({
          where: { restaurantId: user.restaurantId },
          data: { restaurantId: null },
        });
        await tx.restaurant.deleteMany({
          where: { id: user.restaurantId },
        });
      }

      await tx.user.delete({ where: { id: userId } });
    });

    return { message: 'Account deleted successfully.' };
  }
}
