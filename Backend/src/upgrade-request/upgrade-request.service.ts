import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdminService } from '../admin/admin.service.js';
import {
  CreateUpgradeRequestDto,
  RejectUpgradeRequestDto,
} from './dto/create-upgrade-request.dto.js';

@Injectable()
export class UpgradeRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adminService: AdminService,
  ) {}

  // ─── getBillingInfo (Tenant) ───────────────────────────────────────────────
  async getBillingInfo(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
      include: {
        plan: true,
        restaurant: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const restaurantId = user.restaurantId;

    // Usage counts for the restaurant
    const [menuItemCount, bannerSlideCount, activePlans, pendingRequest] =
      await Promise.all([
        restaurantId
          ? this.prisma.menuItem.count({ where: { restaurantId } })
          : 0,
        restaurantId
          ? this.prisma.bannerSlide.count({ where: { restaurantId } })
          : 0,
        this.prisma.plan.findMany({
          where: { isActive: true },
          orderBy: { price: 'asc' },
        }),
        this.prisma.upgradeRequest.findFirst({
          where: {
            userId,
            status: 'PENDING',
          },
          include: {
            requestedPlan: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

    const formattedPlans = activePlans.map((p: any) => ({
      id: p.id,
      name: p.name,
      price: Number(p.price),
      billingInterval: p.billingInterval,
      description: p.description,
      maxMenuItems: p.maxMenuItems,
      maxBannerSlides: p.maxBannerSlides,
      hasInvoicing: p.hasInvoicing ?? true,
      isActive: p.isActive,
    }));

    const currentPlan = user.plan
      ? {
          id: user.plan.id,
          name: user.plan.name,
          price: Number(user.plan.price),
          billingInterval: user.plan.billingInterval,
          description: user.plan.description,
          maxMenuItems: user.plan.maxMenuItems,
          maxBannerSlides: user.plan.maxBannerSlides,
          hasInvoicing: user.plan.hasInvoicing ?? false,
        }
      : {
          id: '',
          name: 'Starter',
          price: 0,
          billingInterval: 'month',
          description: 'Free forever plan',
          maxMenuItems: 20,
          maxBannerSlides: 3,
          hasInvoicing: false,
        };

    return {
      currentPlan,
      usage: {
        menuItemCount,
        maxMenuItems: currentPlan.maxMenuItems,
        bannerSlideCount,
        maxBannerSlides: currentPlan.maxBannerSlides,
      },
      plans: formattedPlans,
      pendingRequest: pendingRequest
        ? {
            id: pendingRequest.id,
            requestedPlanId: pendingRequest.requestedPlanId,
            requestedPlanName: pendingRequest.requestedPlan.name,
            requestedPlanPrice: Number(pendingRequest.requestedPlan.price),
            status: pendingRequest.status,
            note: pendingRequest.note,
            createdAt: pendingRequest.createdAt,
          }
        : null,
    };
  }

  // ─── createUpgradeRequest (Tenant) ─────────────────────────────────────────
  async createUpgradeRequest(userId: string, dto: CreateUpgradeRequestDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
      include: {
        plan: true,
        restaurant: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (user.role === 'ADMIN') {
      throw new BadRequestException(
        'Admin accounts cannot submit tenant subscription upgrade requests.',
      );
    }

    const requestedPlan = await this.prisma.plan.findUnique({
      where: { id: dto.requestedPlanId },
    });

    if (!requestedPlan) {
      throw new NotFoundException('Requested plan was not found.');
    }

    if (!requestedPlan.isActive) {
      throw new BadRequestException('Requested plan is not currently active.');
    }

    if (user.planId === requestedPlan.id) {
      throw new BadRequestException('You are already on this plan.');
    }

    if (user.plan && Number(user.plan.price) >= Number(requestedPlan.price)) {
      throw new BadRequestException(
        'Upgrade requests can only be placed for higher-tier subscription plans.',
      );
    }

    // Check if there is already an active pending request
    const existingPending = await this.prisma.upgradeRequest.findFirst({
      where: {
        userId,
        status: 'PENDING',
      },
      include: { requestedPlan: true },
    });

    if (existingPending) {
      if (existingPending.requestedPlanId === requestedPlan.id) {
        throw new ConflictException(
          `You already have a pending upgrade request for the ${requestedPlan.name} plan.`,
        );
      }

      // If user chooses a different upgrade target, update the existing pending request
      const updated = await this.prisma.upgradeRequest.update({
        where: { id: existingPending.id },
        data: {
          requestedPlanId: requestedPlan.id,
          note: dto.note?.trim() || existingPending.note,
        },
        include: { requestedPlan: true },
      });

      return {
        id: updated.id,
        requestedPlanId: updated.requestedPlanId,
        requestedPlanName: updated.requestedPlan.name,
        requestedPlanPrice: Number(updated.requestedPlan.price),
        status: updated.status,
        note: updated.note,
        createdAt: updated.createdAt,
        message: `Your upgrade request has been updated to the ${requestedPlan.name} plan.`,
      };
    }

    const request = await this.prisma.upgradeRequest.create({
      data: {
        userId,
        restaurantId: user.restaurantId,
        requestedPlanId: requestedPlan.id,
        status: 'PENDING',
        note: dto.note?.trim() || null,
      },
      include: {
        requestedPlan: true,
      },
    });

    return {
      id: request.id,
      requestedPlanId: request.requestedPlanId,
      requestedPlanName: request.requestedPlan.name,
      requestedPlanPrice: Number(request.requestedPlan.price),
      status: request.status,
      note: request.note,
      createdAt: request.createdAt,
      message: `Your upgrade request for the ${requestedPlan.name} plan has been submitted for admin approval.`,
    };
  }

  // ─── getMyStatus (Tenant) ──────────────────────────────────────────────────
  async getMyStatus(userId: string) {
    const pendingRequest = await this.prisma.upgradeRequest.findFirst({
      where: {
        userId,
        status: 'PENDING',
      },
      include: { requestedPlan: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!pendingRequest) {
      return { pendingRequest: null };
    }

    return {
      pendingRequest: {
        id: pendingRequest.id,
        requestedPlanId: pendingRequest.requestedPlanId,
        requestedPlanName: pendingRequest.requestedPlan.name,
        requestedPlanPrice: Number(pendingRequest.requestedPlan.price),
        status: pendingRequest.status,
        note: pendingRequest.note,
        createdAt: pendingRequest.createdAt,
      },
    };
  }

  // ─── cancelUpgradeRequest (Tenant) ─────────────────────────────────────────
  async cancelUpgradeRequest(userId: string, requestId: string) {
    const request = await this.prisma.upgradeRequest.findFirst({
      where: {
        id: requestId,
        userId,
        status: 'PENDING',
      },
    });

    if (!request) {
      throw new NotFoundException(
        'Pending upgrade request not found or already resolved.',
      );
    }

    await this.prisma.upgradeRequest.update({
      where: { id: requestId },
      data: { status: 'CANCELLED' },
    });

    return {
      success: true,
      message: 'Upgrade request has been cancelled.',
    };
  }

  // ─── getAdminUpgradeRequests (Super-Admin) ─────────────────────────────────
  async getAdminUpgradeRequests(status?: string) {
    const where: any = {};
    if (status && status !== 'all') {
      where.status = status;
    }

    const requests = await this.prisma.upgradeRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatar: true,
            status: true,
            plan: {
              select: {
                id: true,
                name: true,
                price: true,
              },
            },
          },
        },
        restaurant: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        requestedPlan: {
          select: {
            id: true,
            name: true,
            price: true,
            billingInterval: true,
            maxMenuItems: true,
            maxBannerSlides: true,
            hasInvoicing: true,
          },
        },
      },
    });

    return requests.map((r: any) => ({
      id: r.id,
      status: r.status,
      note: r.note,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      user: {
        id: r.user.id,
        name: r.user.name,
        email: r.user.email,
        phone: r.user.phone,
        avatar: r.user.avatar,
        status: r.user.status,
        currentPlan: r.user.plan
          ? {
              id: r.user.plan.id,
              name: r.user.plan.name,
              price: Number(r.user.plan.price),
            }
          : { id: '', name: 'Starter', price: 0 },
      },
      restaurant: r.restaurant,
      requestedPlan: {
        id: r.requestedPlan.id,
        name: r.requestedPlan.name,
        price: Number(r.requestedPlan.price),
        billingInterval: r.requestedPlan.billingInterval,
        maxMenuItems: r.requestedPlan.maxMenuItems,
        maxBannerSlides: r.requestedPlan.maxBannerSlides,
        hasInvoicing: r.requestedPlan.hasInvoicing ?? true,
      },
    }));
  }

  // ─── approveUpgradeRequest (Super-Admin) ───────────────────────────────────
  async approveUpgradeRequest(requestId: string) {
    const request = await this.prisma.upgradeRequest.findUnique({
      where: { id: requestId },
      include: {
        user: true,
        requestedPlan: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Upgrade request not found.');
    }

    if (request.status !== 'PENDING') {
      throw new BadRequestException(
        `Cannot approve request with current status "${request.status}".`,
      );
    }

    // Assign plan via AdminService logic
    const updatedUser = await this.adminService.updateUserPlan(request.userId, {
      planId: request.requestedPlanId,
    });

    // Mark request as APPROVED
    const updatedRequest = await this.prisma.upgradeRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED' },
    });

    return {
      success: true,
      message: `Successfully upgraded ${request.user.name} to ${request.requestedPlan.name} plan.`,
      request: updatedRequest,
      user: updatedUser,
    };
  }

  // ─── rejectUpgradeRequest (Super-Admin) ────────────────────────────────────
  async rejectUpgradeRequest(requestId: string, dto?: RejectUpgradeRequestDto) {
    const request = await this.prisma.upgradeRequest.findUnique({
      where: { id: requestId },
      include: { requestedPlan: true, user: true },
    });

    if (!request) {
      throw new NotFoundException('Upgrade request not found.');
    }

    if (request.status !== 'PENDING') {
      throw new BadRequestException(
        `Cannot reject request with current status "${request.status}".`,
      );
    }

    const updatedRequest = await this.prisma.upgradeRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        ...(dto?.note ? { note: dto.note.trim() } : {}),
      },
    });

    return {
      success: true,
      message: `Upgrade request for ${request.user.name} has been rejected.`,
      request: updatedRequest,
    };
  }
}
