import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdminService } from '../admin/admin.service.js';
import { AbaPaywayService } from '../aba-payway/aba-payway.service.js';
import {
  CreateUpgradeRequestDto,
  RejectUpgradeRequestDto,
} from './dto/create-upgrade-request.dto.js';

@Injectable()
export class UpgradeRequestService {
  private readonly logger = new Logger(UpgradeRequestService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adminService: AdminService,
    @Inject(forwardRef(() => AbaPaywayService))
    private readonly abaPaywayService: AbaPaywayService,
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
            status: { in: ['PENDING', 'AWAITING_PAYMENT'] },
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
            paymentMethod: pendingRequest.paymentMethod,
            paymentStatus: pendingRequest.paymentStatus,
            tranId: pendingRequest.tranId,
            amount: pendingRequest.amount ? Number(pendingRequest.amount) : undefined,
            qrString: pendingRequest.qrString,
            qrImage: pendingRequest.qrImage,
            abapayDeeplink: pendingRequest.abapayDeeplink,
            createdAt: pendingRequest.createdAt,
          }
        : null,
    };
  }

  // ─── initiatePaidUpgrade (Tenant: Pay & Upgrade with ABA PayWay) ───────────
  async initiatePaidUpgrade(userId: string, requestedPlanId: string) {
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
      where: { id: requestedPlanId },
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

    const planPrice = Number(requestedPlan.price);
    if (planPrice <= 0) {
      throw new BadRequestException('Paid upgrade requires a plan price greater than $0.');
    }

    // Generate unique transaction ID <= 20 characters for ABA
    const timestampStr = Date.now().toString().slice(-9);
    const randStr = Math.random().toString(36).substring(2, 6).toUpperCase();
    const tranId = `UPG${timestampStr}${randStr}`.slice(0, 20);

    const nameParts = (user.name || 'Customer User').trim().split(' ');
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || 'User';

    // Call shared ABA PayWay QR service
    const qrResult = await this.abaPaywayService.generateQr({
      tranId,
      amount: planPrice,
      currency: 'USD',
      items: [
        {
          name: `${requestedPlan.name} Plan Upgrade`,
          quantity: 1,
          price: planPrice,
        },
      ],
      firstName,
      lastName,
      email: user.email,
      phone: user.phone || undefined,
      customFields: {
        type: 'plan_upgrade',
        userId: user.id,
        restaurantId: user.restaurantId,
        targetPlanId: requestedPlan.id,
      },
      lifetimeMinutes: 15,
      qrImageTemplate: 'template3_color',
    });

    // Check if user already has an active pending/awaiting_payment request
    const existing = await this.prisma.upgradeRequest.findFirst({
      where: {
        userId,
        status: { in: ['PENDING', 'AWAITING_PAYMENT'] },
      },
    });

    let savedRequest;
    if (existing) {
      savedRequest = await this.prisma.upgradeRequest.update({
        where: { id: existing.id },
        data: {
          requestedPlanId: requestedPlan.id,
          status: 'AWAITING_PAYMENT',
          paymentMethod: 'ABA_PAYWAY',
          paymentStatus: 'PENDING',
          tranId,
          amount: planPrice,
          qrString: qrResult.qrString,
          qrImage: qrResult.qrImage,
          abapayDeeplink: qrResult.abapayDeeplink,
          note: null,
        },
        include: { requestedPlan: true },
      });
    } else {
      savedRequest = await this.prisma.upgradeRequest.create({
        data: {
          userId,
          restaurantId: user.restaurantId,
          requestedPlanId: requestedPlan.id,
          status: 'AWAITING_PAYMENT',
          paymentMethod: 'ABA_PAYWAY',
          paymentStatus: 'PENDING',
          tranId,
          amount: planPrice,
          qrString: qrResult.qrString,
          qrImage: qrResult.qrImage,
          abapayDeeplink: qrResult.abapayDeeplink,
        },
        include: { requestedPlan: true },
      });
    }

    return {
      requestId: savedRequest.id,
      tranId,
      requestedPlanId: requestedPlan.id,
      requestedPlanName: requestedPlan.name,
      amount: planPrice,
      currency: 'USD',
      qrString: qrResult.qrString,
      qrImage: qrResult.qrImage,
      abapayDeeplink: qrResult.abapayDeeplink,
      status: savedRequest.status,
      expiresInMinutes: 15,
    };
  }

  // ─── verifyUpgradePayment (Tenant: Polling / Check confirmation) ───────────
  async verifyUpgradePayment(userId: string, requestId: string) {
    const request = await this.prisma.upgradeRequest.findFirst({
      where: { id: requestId, userId },
      include: { requestedPlan: true, user: true },
    });

    if (!request) {
      throw new NotFoundException('Upgrade request not found.');
    }

    if (request.status === 'CANCELLED') {
      return {
        success: false,
        upgraded: false,
        status: 'CANCELLED',
        message: 'This upgrade request has been cancelled.',
      };
    }

    if (request.status === 'APPROVED') {
      return {
        success: true,
        upgraded: true,
        status: 'APPROVED',
        planName: request.requestedPlan.name,
        message: 'Subscription has already been upgraded.',
      };
    }

    if (!request.tranId) {
      throw new BadRequestException('This upgrade request does not have an ABA PayWay transaction.');
    }

    // Call ABA checkTransaction directly
    const checkResult = await this.abaPaywayService.checkTransaction(request.tranId);

    if (checkResult.isPaid) {
      // Auto-upgrade user plan! Bypasses manual admin approval since payment has completed
      await this.adminService.updateUserPlan(request.userId, {
        planId: request.requestedPlanId,
      });

      const updatedRequest = await this.prisma.upgradeRequest.update({
        where: { id: requestId },
        data: {
          status: 'APPROVED',
          paymentStatus: 'PAID',
          paidAt: new Date(),
        },
        include: { requestedPlan: true },
      });

      return {
        success: true,
        upgraded: true,
        status: 'APPROVED',
        planName: updatedRequest.requestedPlan.name,
        message: `Payment confirmed! Successfully upgraded to ${updatedRequest.requestedPlan.name}.`,
      };
    }

    return {
      success: false,
      upgraded: false,
      status: request.status,
      message: 'Payment has not been confirmed yet.',
    };
  }

  // ─── handleAbaPaymentSuccess (Callback Webhook Handler) ───────────────────
  async handleAbaPaymentSuccess(tranId: string, _rawPayload?: any) {
    const request = await this.prisma.upgradeRequest.findFirst({
      where: { tranId },
      include: { requestedPlan: true },
    });

    if (!request) {
      throw new NotFoundException(`Upgrade request with tran_id ${tranId} not found.`);
    }

    if (request.status === 'APPROVED') {
      return { success: true, message: 'Already approved' };
    }

    if (request.status !== 'AWAITING_PAYMENT' && request.status !== 'PENDING') {
      this.logger.warn(
        `Received ABA payment callback for request ${request.id} with status ${request.status}. Ignoring callback to prevent unintended plan upgrade.`,
      );
      return {
        success: false,
        message: `Request is in ${request.status} status; cannot apply upgrade.`,
      };
    }

    // Verify transaction with ABA
    const checkResult = await this.abaPaywayService.checkTransaction(tranId);
    if (!checkResult.isPaid) {
      throw new BadRequestException('Transaction is not confirmed as paid by ABA PayWay.');
    }

    // Auto-upgrade plan
    await this.adminService.updateUserPlan(request.userId, {
      planId: request.requestedPlanId,
    });

    await this.prisma.upgradeRequest.update({
      where: { id: request.id },
      data: {
        status: 'APPROVED',
        paymentStatus: 'PAID',
        paidAt: new Date(),
      },
    });

    return {
      success: true,
      message: `Plan upgraded to ${request.requestedPlan.name}`,
    };
  }

  // ─── createUpgradeRequest (Tenant: Manual Review Fallback) ─────────────────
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

    // Check if there is already an active pending request (either PENDING or AWAITING_PAYMENT)
    const existingPending = await this.prisma.upgradeRequest.findFirst({
      where: {
        userId,
        status: { in: ['PENDING', 'AWAITING_PAYMENT'] },
      },
      include: { requestedPlan: true },
    });

    if (existingPending) {
      if (
        existingPending.requestedPlanId === requestedPlan.id &&
        existingPending.status === 'PENDING'
      ) {
        throw new ConflictException(
          `You already have a pending upgrade request for the ${requestedPlan.name} plan.`,
        );
      }

      // If user chooses a different upgrade target or switches from AWAITING_PAYMENT to manual
      const updated = await this.prisma.upgradeRequest.update({
        where: { id: existingPending.id },
        data: {
          requestedPlanId: requestedPlan.id,
          status: 'PENDING',
          paymentMethod: 'MANUAL',
          paymentStatus: 'PENDING',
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
        paymentMethod: 'MANUAL',
        paymentStatus: 'PENDING',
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
        status: { in: ['PENDING', 'AWAITING_PAYMENT'] },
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
        paymentMethod: pendingRequest.paymentMethod,
        paymentStatus: pendingRequest.paymentStatus,
        tranId: pendingRequest.tranId,
        amount: pendingRequest.amount ? Number(pendingRequest.amount) : undefined,
        qrString: pendingRequest.qrString,
        qrImage: pendingRequest.qrImage,
        abapayDeeplink: pendingRequest.abapayDeeplink,
        createdAt: pendingRequest.createdAt,
      },
    };
  }

  // ─── getUpgradeRequestById (Tenant) ─────────────────────────────────────────
  async getUpgradeRequestById(
    user: { id: string; restaurantId?: string | null; role?: string },
    requestId: string,
  ) {
    const request = await this.prisma.upgradeRequest.findUnique({
      where: { id: requestId },
      include: {
        requestedPlan: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Upgrade request not found.');
    }

    // Scoped to the logged-in user's restaurant:
    // Do NOT allow fetching another restaurant's upgrade request.
    // Check restaurantId matches req.user's restaurant. Return 404 if not, not 403, to avoid leaking existence.
    const isMatchingRestaurant =
      Boolean(user.restaurantId && request.restaurantId === user.restaurantId);
    const isMatchingUser = request.userId === user.id;

    if (!isMatchingRestaurant && !isMatchingUser) {
      throw new NotFoundException('Upgrade request not found.');
    }

    const requestedPlan = request.requestedPlan;
    const requestedPlanPrice = requestedPlan ? Number(requestedPlan.price) : 0;
    const amount = request.amount ? Number(request.amount) : requestedPlanPrice;

    return {
      requestId: request.id,
      id: request.id,
      tranId: request.tranId,
      requestedPlanId: request.requestedPlanId,
      requestedPlanName: requestedPlan ? requestedPlan.name : '',
      requestedPlanPrice,
      amount,
      currency: 'USD',
      qrString: request.qrString,
      qrImage: request.qrImage,
      abapayDeeplink: request.abapayDeeplink,
      status: request.status,
      note: request.note,
      paymentMethod: request.paymentMethod,
      paymentStatus: request.paymentStatus,
      createdAt: request.createdAt,
      expiresInMinutes: 15,
    };
  }

  // ─── cancelUpgradeRequest (Tenant) ─────────────────────────────────────────
  async cancelUpgradeRequest(userId: string, requestId: string) {
    const request = await this.prisma.upgradeRequest.findFirst({
      where: {
        id: requestId,
        userId,
        status: { in: ['PENDING', 'AWAITING_PAYMENT'] },
      },
    });

    if (!request) {
      throw new NotFoundException(
        'Pending upgrade request not found or already resolved.',
      );
    }

    // Attempt to close/void transaction on ABA PayWay if active
    if (request.tranId && request.paymentMethod === 'ABA_PAYWAY') {
      try {
        await this.abaPaywayService.closeTransaction(request.tranId);
      } catch (err: any) {
        this.logger.warn(
          `Failed to close ABA transaction ${request.tranId}: ${err.message}`,
        );
      }
    }

    await this.prisma.upgradeRequest.update({
      where: { id: requestId },
      data: {
        status: 'CANCELLED',
        paymentStatus: 'CANCELLED',
      },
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
      paymentMethod: r.paymentMethod,
      paymentStatus: r.paymentStatus,
      tranId: r.tranId,
      amount: r.amount ? Number(r.amount) : undefined,
      paidAt: r.paidAt,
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

    if (request.status !== 'PENDING' && request.status !== 'AWAITING_PAYMENT') {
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
      data: {
        status: 'APPROVED',
        paymentStatus: 'PAID',
        paidAt: new Date(),
      },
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

    if (request.status !== 'PENDING' && request.status !== 'AWAITING_PAYMENT') {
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
