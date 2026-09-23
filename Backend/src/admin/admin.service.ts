import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from '../auth/auth.service.js';
import { AdminUsersQueryDto } from './dto/admin-users-query.dto.js';
import { UpdatePlanDto } from './dto/update-plan.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { CreatePlanDto } from './dto/create-plan.dto.js';
import { UpdatePlanDetailsDto } from './dto/update-plan-details.dto.js';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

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
      pendingUpgradeRequests,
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
      this.prisma.upgradeRequest?.count
        ? this.prisma.upgradeRequest.count({
            where: { status: { in: ['PENDING', 'AWAITING_PAYMENT'] } },
          })
        : 0,
    ]);

    const plansBreakdown = plans.map((p: any) => ({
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
      pendingUpgradeRequests,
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
      billingInterval: p.billingInterval,
      description: p.description,
      maxMenuItems: p.maxMenuItems,
      maxBannerSlides: p.maxBannerSlides,
      isActive: p.isActive,
      hasInvoicing: p.hasInvoicing,
      userCount: p._count.users,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));
  }

  // ─── createPlan ────────────────────────────────────────────────────────────
  async createPlan(dto: CreatePlanDto) {
    const trimmedName = dto.name.trim();
    if (!trimmedName) {
      throw new BadRequestException('Plan name is required.');
    }

    const existing = await this.prisma.plan.findFirst({
      where: { name: { equals: trimmedName, mode: 'insensitive' } },
    });
    if (existing) {
      throw new ConflictException(`A plan with the name "${trimmedName}" already exists.`);
    }

    const plan = await this.prisma.plan.create({
      data: {
        name: trimmedName,
        price: dto.price,
        billingInterval: dto.billingInterval?.trim() || 'month',
        description: dto.description?.trim() || null,
        maxMenuItems: dto.maxMenuItems !== undefined ? dto.maxMenuItems : 20,
        maxBannerSlides: dto.maxBannerSlides !== undefined ? dto.maxBannerSlides : 3,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        hasInvoicing: dto.hasInvoicing !== undefined ? dto.hasInvoicing : true,
      },
      include: {
        _count: {
          select: { users: { where: { deletedAt: null, role: 'USER' } } },
        },
      },
    });

    return {
      id: plan.id,
      name: plan.name,
      price: Number(plan.price),
      billingInterval: plan.billingInterval,
      description: plan.description,
      maxMenuItems: plan.maxMenuItems,
      maxBannerSlides: plan.maxBannerSlides,
      isActive: plan.isActive,
      hasInvoicing: plan.hasInvoicing,
      userCount: plan._count.users,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    };
  }

  // ─── updatePlan ────────────────────────────────────────────────────────────
  async updatePlan(id: string, dto: UpdatePlanDetailsDto) {
    const plan = await this.prisma.plan.findUnique({
      where: { id },
    });
    if (!plan) {
      throw new NotFoundException('Plan not found.');
    }

    const dataToUpdate: any = {};

    if (dto.name !== undefined && dto.name.trim()) {
      const trimmedName = dto.name.trim();
      if (trimmedName.toLowerCase() !== plan.name.toLowerCase()) {
        const existing = await this.prisma.plan.findFirst({
          where: { name: { equals: trimmedName, mode: 'insensitive' } },
        });
        if (existing) {
          throw new ConflictException(`A plan with the name "${trimmedName}" already exists.`);
        }
      }
      dataToUpdate.name = trimmedName;
    }

    if (dto.price !== undefined) {
      dataToUpdate.price = dto.price;
    }

    if (dto.billingInterval !== undefined) {
      dataToUpdate.billingInterval = dto.billingInterval.trim() || 'month';
    }

    if (dto.description !== undefined) {
      dataToUpdate.description = dto.description ? dto.description.trim() : null;
    }

    if (dto.maxMenuItems !== undefined) {
      dataToUpdate.maxMenuItems = dto.maxMenuItems;
    }

    if (dto.maxBannerSlides !== undefined) {
      dataToUpdate.maxBannerSlides = dto.maxBannerSlides;
    }

    if (dto.isActive !== undefined) {
      dataToUpdate.isActive = dto.isActive;
    }

    if (dto.hasInvoicing !== undefined) {
      dataToUpdate.hasInvoicing = dto.hasInvoicing;
    }

    const updated = await this.prisma.plan.update({
      where: { id },
      data: dataToUpdate,
      include: {
        _count: {
          select: { users: { where: { deletedAt: null, role: 'USER' } } },
        },
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      price: Number(updated.price),
      billingInterval: updated.billingInterval,
      description: updated.description,
      maxMenuItems: updated.maxMenuItems,
      maxBannerSlides: updated.maxBannerSlides,
      isActive: updated.isActive,
      hasInvoicing: updated.hasInvoicing,
      userCount: updated._count.users,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  // ─── deletePlan ────────────────────────────────────────────────────────────
  async deletePlan(id: string) {
    const plan = await this.prisma.plan.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: { where: { deletedAt: null, role: 'USER' } } },
        },
      },
    });
    if (!plan) {
      throw new NotFoundException('Plan not found.');
    }

    if (plan._count.users > 0) {
      throw new BadRequestException(
        `Cannot delete plan "${plan.name}" because it currently has ${plan._count.users} active user(s) assigned. Please reassign existing tenants or deactivate the plan instead.`,
      );
    }

    await this.prisma.plan.delete({
      where: { id },
    });

    return { success: true, message: `Plan "${plan.name}" has been deleted.` };
  }

  // ─── getUsers ───────────────────────────────────────────────────────────────
  async getUsers(query: AdminUsersQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (query.role && query.role !== 'all') {
      where.role = query.role;
    } else if (query.role === 'all') {
      // Do not filter by role
    } else {
      where.role = 'USER';
    }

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
          upgradeRequests: {
            where: { status: 'PENDING' },
            take: 1,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              requestedPlan: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                },
              },
              createdAt: true,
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
      pendingUpgrade: u.upgradeRequests && u.upgradeRequests.length > 0
        ? {
            id: u.upgradeRequests[0].id,
            requestedPlan: {
              id: u.upgradeRequests[0].requestedPlan.id,
              name: u.upgradeRequests[0].requestedPlan.name,
              price: Number(u.upgradeRequests[0].requestedPlan.price),
            },
            createdAt: u.upgradeRequests[0].createdAt,
          }
        : null,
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

    if (targetPlan.isActive === false && user.planId !== targetPlan.id) {
      throw new BadRequestException('Cannot assign a deactivated plan to a user.');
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
        billingInterval: targetPlan.billingInterval,
        description: targetPlan.description,
        maxMenuItems: targetPlan.maxMenuItems,
        maxBannerSlides: targetPlan.maxBannerSlides,
        isActive: targetPlan.isActive,
        hasInvoicing: targetPlan.hasInvoicing,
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

  // ─── createUser ─────────────────────────────────────────────────────────────
  async createUser(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existing) {
      throw new ConflictException('Email already in use.');
    }

    const passwordHash = await this.authService.hashPassword(dto.password);
    const name = dto.name.trim();

    if (dto.role === 'ADMIN') {
      const user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          name,
          role: 'ADMIN',
          status: 'ACTIVE',
        },
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        phone: user.phone,
        avatar: user.avatar,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        plan: { id: '', name: 'None', price: 0 },
        restaurant: null,
      };
    }

    // Role is USER: ensure default Starter plan exists
    let starterPlan = await this.prisma.plan.findUnique({
      where: { name: 'Starter' },
    });
    if (!starterPlan) {
      starterPlan = await this.prisma.plan.create({
        data: { name: 'Starter', price: 0, description: 'Free forever plan' },
      });
    }

    if (dto.restaurantName && dto.restaurantName.trim()) {
      const restaurantName = dto.restaurantName.trim();
      let slug = slugify(restaurantName);
      const count = await this.prisma.restaurant.count({
        where: { slug: { startsWith: slug } },
      });
      if (count > 0) slug = `${slug}-${count}`;

      const result = await this.prisma.client.$transaction(async (tx: any) => {
        const newUser = await tx.user.create({
          data: {
            email,
            passwordHash,
            name,
            role: 'USER',
            status: 'ACTIVE',
            planId: starterPlan.id,
          },
        });
        const restaurant = await tx.restaurant.create({
          data: { name: restaurantName, slug, ownerId: newUser.id },
        });
        const updatedUser = await tx.user.update({
          where: { id: newUser.id },
          data: { restaurantId: restaurant.id },
          include: { plan: true },
        });
        return { user: updatedUser, restaurant };
      });

      return {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        status: result.user.status,
        phone: result.user.phone,
        avatar: result.user.avatar,
        createdAt: result.user.createdAt,
        updatedAt: result.user.updatedAt,
        plan: {
          id: starterPlan.id,
          name: starterPlan.name,
          price: Number(starterPlan.price),
        },
        restaurant: {
          id: result.restaurant.id,
          name: result.restaurant.name,
          slug: result.restaurant.slug,
        },
      };
    }

    // Role is USER without restaurant
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: 'USER',
        status: 'ACTIVE',
        planId: starterPlan.id,
      },
      include: { plan: true },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      phone: user.phone,
      avatar: user.avatar,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      plan: {
        id: starterPlan.id,
        name: starterPlan.name,
        price: Number(starterPlan.price),
      },
      restaurant: null,
    };
  }

  // ─── updateUserRole ─────────────────────────────────────────────────────────
  async updateUserRole(currentAdminId: string, targetUserId: string, dto: UpdateRoleDto) {
    if (currentAdminId === targetUserId) {
      throw new BadRequestException('You cannot modify your own admin role to prevent locking yourself out.');
    }

    const user = await this.prisma.user.findFirst({
      where: { id: targetUserId, deletedAt: null },
      include: { plan: true, restaurant: { select: { id: true, name: true, slug: true } } },
    });
    if (!user) throw new NotFoundException('User not found.');

    const newRole = dto.role;

    if (newRole === 'ADMIN') {
      const updated = await this.prisma.user.update({
        where: { id: targetUserId },
        data: { role: 'ADMIN', planId: null },
        include: { plan: true, restaurant: { select: { id: true, name: true, slug: true } } },
      });

      // Revoke active refresh tokens
      await this.prisma.refreshToken.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      return {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        status: updated.status,
        plan: null,
        restaurant: updated.restaurant,
      };
    } else {
      // Role demoted to USER: ensure plan is set
      let starterPlan = await this.prisma.plan.findUnique({
        where: { name: 'Starter' },
      });
      if (!starterPlan) {
        starterPlan = await this.prisma.plan.create({
          data: { name: 'Starter', price: 0, description: 'Free forever plan' },
        });
      }

      const updated = await this.prisma.user.update({
        where: { id: targetUserId },
        data: { role: 'USER', planId: user.planId || starterPlan.id },
        include: { plan: true, restaurant: { select: { id: true, name: true, slug: true } } },
      });

      // Revoke active refresh tokens
      await this.prisma.refreshToken.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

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
        restaurant: updated.restaurant,
      };
    }
  }

  // ─── updateUser ─────────────────────────────────────────────────────────────
  async updateUser(targetUserId: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findFirst({
      where: { id: targetUserId, deletedAt: null },
      include: { plan: true, restaurant: { select: { id: true, name: true, slug: true } } },
    });
    if (!user) throw new NotFoundException('User not found.');

    const dataToUpdate: any = {};

    if (dto.name !== undefined && dto.name.trim()) {
      dataToUpdate.name = dto.name.trim();
    }

    if (dto.phone !== undefined) {
      dataToUpdate.phone = dto.phone ? dto.phone.trim() : null;
    }

    if (dto.email !== undefined) {
      const trimmedEmail = dto.email.trim().toLowerCase();
      if (trimmedEmail !== user.email.toLowerCase()) {
        const existing = await this.prisma.user.findUnique({
          where: { email: trimmedEmail },
        });
        if (existing) {
          throw new ConflictException('Email already in use.');
        }
        dataToUpdate.email = trimmedEmail;
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: dataToUpdate,
      include: {
        plan: true,
        restaurant: { select: { id: true, name: true, slug: true } },
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      avatar: updated.avatar,
      role: updated.role,
      status: updated.status,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      plan: updated.plan
        ? {
            id: updated.plan.id,
            name: updated.plan.name,
            price: Number(updated.plan.price),
          }
        : null,
      restaurant: updated.restaurant,
    };
  }
}
