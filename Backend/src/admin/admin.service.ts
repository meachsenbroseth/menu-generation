import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdminUsersQueryDto } from './dto/admin-users-query.dto.js';
import { UpdatePlanDto } from './dto/update-plan.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── getSummary ─────────────────────────────────────────────────────────────
  async getSummary() {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const [
      totalUsers,
      newSignupsThisWeek,
      activeUsers,
      suspendedUsers,
      totalRestaurants,
      totalInvoices,
      plans,
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null, role: 'USER' } }),
      this.prisma.user.count({
        where: {
          deletedAt: null,
          role: 'USER',
          createdAt: { gte: oneWeekAgo },
        },
      }),
      this.prisma.user.count({
        where: { deletedAt: null, role: 'USER', status: 'ACTIVE' },
      }),
      this.prisma.user.count({
        where: { deletedAt: null, role: 'USER', status: 'SUSPENDED' },
      }),
      this.prisma.restaurant.count(),
      this.prisma.invoice.count(),
      this.prisma.plan.findMany({
        select: {
          id: true,
          name: true,
          price: true,
          _count: {
            select: {
              users: { where: { deletedAt: null, role: 'USER' } },
            },
          },
        },
      }),
    ]);

    const plansBreakdown = plans.map((p) => ({
      id: p.id,
      name: p.name,
      price: Number(p.price),
      count: p._count.users,
    }));

    return {
      totalUsers,
      newSignupsThisWeek,
      activeUsers,
      suspendedUsers,
      totalRestaurants,
      totalInvoices,
      plansBreakdown,
    };
  }

  // ─── getPlans ───────────────────────────────────────────────────────────────
  async getPlans() {
    const plans = await this.prisma.plan.findMany({
      orderBy: { price: 'asc' },
      include: {
        _count: {
          select: { users: { where: { deletedAt: null, role: 'USER' } } },
        },
      },
    });

    return plans.map((p) => ({
      id: p.id,
      name: p.name,
      price: Number(p.price),
      description: p.description,
      userCount: p._count.users,
    }));
  }

  // ─── getUsers ───────────────────────────────────────────────────────────────
  async getUsers(query: AdminUsersQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      role: 'USER',
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.plan) {
      where.plan = {
        name: {
          equals: query.plan,
          mode: 'insensitive',
        },
      };
    }

    if (query.search && query.search.trim()) {
      const s = query.search.trim();
      where.OR = [
        { name: { contains: s, mode: 'insensitive' } },
        { email: { contains: s, mode: 'insensitive' } },
        {
          restaurant: {
            name: { contains: s, mode: 'insensitive' },
          },
        },
        {
          restaurant: {
            slug: { contains: s, mode: 'insensitive' },
          },
        },
      ];
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          phone: true,
          avatar: true,
          createdAt: true,
          updatedAt: true,
          plan: {
            select: {
              id: true,
              name: true,
              price: true,
            },
          },
          restaurant: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      }),
    ]);

    const formattedUsers = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      phone: u.phone,
      avatar: u.avatar,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      plan: u.plan
        ? {
            id: u.plan.id,
            name: u.plan.name,
            price: Number(u.plan.price),
          }
        : { id: '', name: 'Starter', price: 0 },
      restaurant: u.restaurant,
    }));

    return {
      users: formattedUsers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ─── getUserById ────────────────────────────────────────────────────────────
  async getUserById(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        phone: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        plan: {
          select: {
            id: true,
            name: true,
            price: true,
            description: true,
          },
        },
        restaurant: {
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            logoUrl: true,
            defaultCurrency: true,
            defaultLanguage: true,
            roundingMode: true,
            invoicePrefix: true,
            createdAt: true,
            _count: {
              select: {
                categories: true,
                menuItems: true,
                invoices: true,
              },
            },
            invoices: {
              take: 5,
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                invoiceNumber: true,
                totalUsd: true,
                totalKhr: true,
                paymentMethod: true,
                status: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return {
      ...user,
      plan: user.plan
        ? {
            ...user.plan,
            price: Number(user.plan.price),
          }
        : { id: '', name: 'Starter', price: 0, description: 'Free' },
    };
  }

  // ─── updateUserPlan ─────────────────────────────────────────────────────────
  async updateUserPlan(userId: string, dto: UpdatePlanDto) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user) throw new NotFoundException('User not found.');

    if (user.role === 'ADMIN') {
      throw new BadRequestException('Admin accounts do not have tenant subscription plans.');
    }

    let targetPlan = null;
    if (dto.planId) {
      targetPlan = await this.prisma.plan.findUnique({
        where: { id: dto.planId },
      });
    } else if (dto.planName) {
      targetPlan = await this.prisma.plan.findFirst({
        where: { name: { equals: dto.planName, mode: 'insensitive' } },
      });
    }

    if (!targetPlan) {
      throw new BadRequestException('Specified plan was not found.');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { planId: targetPlan.id },
      include: {
        plan: true,
        restaurant: { select: { id: true, name: true, slug: true } },
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      status: updated.status,
      plan: {
        id: targetPlan.id,
        name: targetPlan.name,
        price: Number(targetPlan.price),
      },
    };
  }

  // ─── updateUserStatus ───────────────────────────────────────────────────────
  async updateUserStatus(userId: string, dto: UpdateStatusDto) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user) throw new NotFoundException('User not found.');

    if (user.role === 'ADMIN') {
      throw new BadRequestException('Admin accounts cannot be suspended via tenant status management.');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { status: dto.status as any },
      include: {
        plan: true,
      },
    });

    // If suspended, revoke all active refresh tokens immediately
    if (dto.status === 'SUSPENDED') {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      status: updated.status,
      plan: updated.plan
        ? {
            id: updated.plan.id,
            name: updated.plan.name,
            price: Number(updated.plan.price),
          }
        : null,
    };
  }

  // ─── deleteUser ─────────────────────────────────────────────────────────────
  async deleteUser(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user) throw new NotFoundException('User not found.');

    if (user.role === 'ADMIN') {
      throw new BadRequestException('Admin accounts cannot be deleted via tenant management.');
    }

    // Soft delete user and revoke all active refresh tokens
    await this.prisma.client.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { deletedAt: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'User deleted successfully.' };
  }
}
