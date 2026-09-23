import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UpgradeRequestService } from './upgrade-request.service.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('UpgradeRequestService', () => {
  let service: UpgradeRequestService;
  let prismaMock: any;
  let adminServiceMock: any;
  let abaPaywayServiceMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: vi.fn(),
      },
      plan: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
      },
      menuItem: {
        count: vi.fn(),
      },
      bannerSlide: {
        count: vi.fn(),
      },
      upgradeRequest: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
    };

    adminServiceMock = {
      updateUserPlan: vi.fn(),
    };

    abaPaywayServiceMock = {
      generateQr: vi.fn(),
      checkTransaction: vi.fn(),
      closeTransaction: vi.fn(),
    };

    service = new UpgradeRequestService(
      prismaMock,
      adminServiceMock,
      abaPaywayServiceMock,
    );
  });

  describe('createUpgradeRequest', () => {
    it('throws BadRequestException if user is ADMIN', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'admin-1',
        role: 'ADMIN',
      });

      await expect(
        service.createUpgradeRequest('admin-1', { requestedPlanId: 'plan-2' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException if requested plan not found', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
        planId: 'starter-id',
        plan: { id: 'starter-id', price: 0 },
      });
      prismaMock.plan.findUnique.mockResolvedValue(null);

      await expect(
        service.createUpgradeRequest('user-1', { requestedPlanId: 'unknown-plan' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException if user is already on the requested plan', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
        planId: 'plan-grow',
        plan: { id: 'plan-grow', price: 19 },
      });
      prismaMock.plan.findUnique.mockResolvedValue({
        id: 'plan-grow',
        price: 19,
        isActive: true,
      });

      await expect(
        service.createUpgradeRequest('user-1', { requestedPlanId: 'plan-grow' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if requested plan price is lower than current plan', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
        planId: 'plan-grow',
        plan: { id: 'plan-grow', price: 19 },
      });
      prismaMock.plan.findUnique.mockResolvedValue({
        id: 'plan-starter',
        price: 0,
        isActive: true,
      });

      await expect(
        service.createUpgradeRequest('user-1', { requestedPlanId: 'plan-starter' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('successfully creates an upgrade request for a higher tier plan', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
        planId: 'plan-starter',
        restaurantId: 'rest-1',
        plan: { id: 'plan-starter', price: 0 },
      });
      prismaMock.plan.findUnique.mockResolvedValue({
        id: 'plan-grow',
        name: 'Grow',
        price: 19,
        isActive: true,
      });
      prismaMock.upgradeRequest.findFirst.mockResolvedValue(null);
      prismaMock.upgradeRequest.create.mockResolvedValue({
        id: 'req-1',
        userId: 'user-1',
        restaurantId: 'rest-1',
        requestedPlanId: 'plan-grow',
        status: 'PENDING',
        note: 'Upgrading for more dishes',
        createdAt: new Date(),
        requestedPlan: { name: 'Grow', price: 19 },
      });

      const result = await service.createUpgradeRequest('user-1', {
        requestedPlanId: 'plan-grow',
        note: 'Upgrading for more dishes',
      });

      expect(result.status).toBe('PENDING');
      expect(result.requestedPlanName).toBe('Grow');
      expect(prismaMock.upgradeRequest.create).toHaveBeenCalled();
    });

    it('updates existing pending request if user changes requested plan', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
        planId: 'plan-starter',
        restaurantId: 'rest-1',
        plan: { id: 'plan-starter', price: 0 },
      });
      prismaMock.plan.findUnique.mockResolvedValue({
        id: 'plan-grow-plus',
        name: 'Grow Plus',
        price: 29,
        isActive: true,
      });
      prismaMock.upgradeRequest.findFirst.mockResolvedValue({
        id: 'existing-req',
        requestedPlanId: 'plan-grow',
        note: 'First note',
      });
      prismaMock.upgradeRequest.update.mockResolvedValue({
        id: 'existing-req',
        requestedPlanId: 'plan-grow-plus',
        status: 'PENDING',
        note: 'New note',
        createdAt: new Date(),
        requestedPlan: { name: 'Grow Plus', price: 29 },
      });

      const result = await service.createUpgradeRequest('user-1', {
        requestedPlanId: 'plan-grow-plus',
        note: 'New note',
      });

      expect(result.requestedPlanName).toBe('Grow Plus');
      expect(prismaMock.upgradeRequest.update).toHaveBeenCalled();
    });
  });

  describe('approveUpgradeRequest', () => {
    it('approves pending request and updates user plan via adminService', async () => {
      prismaMock.upgradeRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        userId: 'user-1',
        requestedPlanId: 'plan-grow',
        status: 'PENDING',
        user: { name: 'Chef Sophy' },
        requestedPlan: { name: 'Grow' },
      });
      adminServiceMock.updateUserPlan.mockResolvedValue({
        id: 'user-1',
        plan: { id: 'plan-grow', name: 'Grow' },
      });
      prismaMock.upgradeRequest.update.mockResolvedValue({
        id: 'req-1',
        status: 'APPROVED',
      });

      const result = await service.approveUpgradeRequest('req-1');

      expect(adminServiceMock.updateUserPlan).toHaveBeenCalledWith('user-1', {
        planId: 'plan-grow',
      });
      expect(prismaMock.upgradeRequest.update).toHaveBeenCalledWith({
        where: { id: 'req-1' },
        data: {
          status: 'APPROVED',
          paymentStatus: 'PAID',
          paidAt: expect.any(Date),
        },
      });
      expect(result.success).toBe(true);
    });

    it('throws BadRequestException if request is already approved or rejected', async () => {
      prismaMock.upgradeRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        status: 'APPROVED',
      });

      await expect(service.approveUpgradeRequest('req-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('initiatePaidUpgrade', () => {
    it('generates ABA QR and saves request with AWAITING_PAYMENT status', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        name: 'Sokha Chan',
        email: 'sokha@example.com',
        phone: '012345678',
        restaurantId: 'rest-1',
        role: 'USER',
        planId: 'starter-id',
        plan: { id: 'starter-id', price: 0 },
      });

      prismaMock.plan.findUnique.mockResolvedValue({
        id: 'plan-grow',
        name: 'Grow',
        price: 19,
        isActive: true,
      });

      abaPaywayServiceMock.generateQr.mockResolvedValue({
        qrString: '00020101...',
        qrImage: 'data:image/png;base64,...',
        abapayDeeplink: 'abamobilebank://...',
        tranId: 'UPG123456789',
        amount: 19,
        currency: 'USD',
      });

      prismaMock.upgradeRequest.findFirst.mockResolvedValue(null);
      prismaMock.upgradeRequest.create.mockResolvedValue({
        id: 'req-pay-1',
        requestedPlanId: 'plan-grow',
        status: 'AWAITING_PAYMENT',
        requestedPlan: { name: 'Grow' },
      });

      const res = await service.initiatePaidUpgrade('user-1', 'plan-grow');

      expect(abaPaywayServiceMock.generateQr).toHaveBeenCalled();
      expect(prismaMock.upgradeRequest.create).toHaveBeenCalled();
      expect(res.status).toBe('AWAITING_PAYMENT');
      expect(res.amount).toBe(19);
      expect(res.qrString).toBe('00020101...');
    });
  });

  describe('verifyUpgradePayment', () => {
    it('auto-upgrades plan and marks request APPROVED when ABA reports payment confirmed', async () => {
      prismaMock.upgradeRequest.findFirst.mockResolvedValue({
        id: 'req-pay-1',
        userId: 'user-1',
        requestedPlanId: 'plan-grow',
        tranId: 'UPG123456789',
        status: 'AWAITING_PAYMENT',
        requestedPlan: { name: 'Grow' },
        user: { name: 'Sokha Chan' },
      });

      abaPaywayServiceMock.checkTransaction.mockResolvedValue({
        isPaid: true,
        paymentStatus: 'APPROVED',
      });

      adminServiceMock.updateUserPlan.mockResolvedValue({
        id: 'user-1',
        plan: { id: 'plan-grow', name: 'Grow' },
      });

      prismaMock.upgradeRequest.update.mockResolvedValue({
        id: 'req-pay-1',
        status: 'APPROVED',
        requestedPlan: { name: 'Grow' },
      });

      const res = await service.verifyUpgradePayment('user-1', 'req-pay-1');

      expect(abaPaywayServiceMock.checkTransaction).toHaveBeenCalledWith('UPG123456789');
      expect(adminServiceMock.updateUserPlan).toHaveBeenCalledWith('user-1', {
        planId: 'plan-grow',
      });
      expect(res.upgraded).toBe(true);
      expect(res.status).toBe('APPROVED');
    });

    it('returns upgraded=false when ABA reports transaction still pending', async () => {
      prismaMock.upgradeRequest.findFirst.mockResolvedValue({
        id: 'req-pay-1',
        userId: 'user-1',
        requestedPlanId: 'plan-grow',
        tranId: 'UPG123456789',
        status: 'AWAITING_PAYMENT',
        requestedPlan: { name: 'Grow' },
        user: { name: 'Sokha Chan' },
      });

      abaPaywayServiceMock.checkTransaction.mockResolvedValue({
        isPaid: false,
        paymentStatus: 'PENDING',
      });

      const res = await service.verifyUpgradePayment('user-1', 'req-pay-1');

      expect(res.upgraded).toBe(false);
      expect(adminServiceMock.updateUserPlan).not.toHaveBeenCalled();
    });
  });

  describe('getUpgradeRequestById', () => {
    it('returns upgrade request data when found and matches restaurant', async () => {
      prismaMock.upgradeRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        userId: 'user-1',
        restaurantId: 'rest-1',
        requestedPlanId: 'plan-grow',
        status: 'AWAITING_PAYMENT',
        note: null,
        paymentMethod: 'ABA_PAYWAY',
        paymentStatus: 'PENDING',
        tranId: 'UPG987654321',
        amount: '19.00',
        qrString: 'khqr_data_string',
        qrImage: 'data:image/png;base64,abc',
        abapayDeeplink: 'abamobile://...',
        createdAt: new Date(),
        requestedPlan: {
          id: 'plan-grow',
          name: 'Grow',
          price: '19.00',
        },
      });

      const res = await service.getUpgradeRequestById(
        { id: 'user-1', restaurantId: 'rest-1' },
        'req-1',
      );

      expect(res.requestId).toBe('req-1');
      expect(res.id).toBe('req-1');
      expect(res.requestedPlanName).toBe('Grow');
      expect(res.amount).toBe(19);
      expect(res.currency).toBe('USD');
      expect(res.tranId).toBe('UPG987654321');
      expect(res.qrImage).toBe('data:image/png;base64,abc');
      expect(res.status).toBe('AWAITING_PAYMENT');
    });

    it('returns request data even when status is already APPROVED', async () => {
      prismaMock.upgradeRequest.findUnique.mockResolvedValue({
        id: 'req-approved',
        userId: 'user-1',
        restaurantId: 'rest-1',
        requestedPlanId: 'plan-grow',
        status: 'APPROVED',
        note: null,
        paymentMethod: 'ABA_PAYWAY',
        paymentStatus: 'PAID',
        tranId: 'UPG987654321',
        amount: '19.00',
        createdAt: new Date(),
        requestedPlan: {
          id: 'plan-grow',
          name: 'Grow',
          price: '19.00',
        },
      });

      const res = await service.getUpgradeRequestById(
        { id: 'user-1', restaurantId: 'rest-1' },
        'req-approved',
      );

      expect(res.status).toBe('APPROVED');
      expect(res.requestedPlanName).toBe('Grow');
    });

    it('throws NotFoundException when request belongs to another restaurant', async () => {
      prismaMock.upgradeRequest.findUnique.mockResolvedValue({
        id: 'req-other',
        userId: 'other-user',
        restaurantId: 'other-restaurant',
        requestedPlanId: 'plan-grow',
        status: 'AWAITING_PAYMENT',
        requestedPlan: { id: 'plan-grow', name: 'Grow', price: '19.00' },
      });

      await expect(
        service.getUpgradeRequestById(
          { id: 'user-1', restaurantId: 'rest-1' },
          'req-other',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when request is not found', async () => {
      prismaMock.upgradeRequest.findUnique.mockResolvedValue(null);

      await expect(
        service.getUpgradeRequestById(
          { id: 'user-1', restaurantId: 'rest-1' },
          'nonexistent-id',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('cancelUpgradeRequest', () => {
    it('cancels an active ABA_PAYWAY request, calls closeTransaction, and updates DB status to CANCELLED', async () => {
      prismaMock.upgradeRequest.findFirst.mockResolvedValue({
        id: 'req-awaiting',
        userId: 'user-1',
        status: 'AWAITING_PAYMENT',
        paymentMethod: 'ABA_PAYWAY',
        tranId: 'UPG123456789',
      });
      abaPaywayServiceMock.closeTransaction.mockResolvedValue({ success: true });
      prismaMock.upgradeRequest.update.mockResolvedValue({
        id: 'req-awaiting',
        status: 'CANCELLED',
        paymentStatus: 'CANCELLED',
      });

      const res = await service.cancelUpgradeRequest('user-1', 'req-awaiting');

      expect(abaPaywayServiceMock.closeTransaction).toHaveBeenCalledWith('UPG123456789');
      expect(prismaMock.upgradeRequest.update).toHaveBeenCalledWith({
        where: { id: 'req-awaiting' },
        data: {
          status: 'CANCELLED',
          paymentStatus: 'CANCELLED',
        },
      });
      expect(res.success).toBe(true);
      expect(res.message).toBe('Upgrade request has been cancelled.');
    });

    it('cancels a manual pending request without calling ABA closeTransaction', async () => {
      prismaMock.upgradeRequest.findFirst.mockResolvedValue({
        id: 'req-manual',
        userId: 'user-1',
        status: 'PENDING',
        paymentMethod: 'MANUAL',
        tranId: null,
      });
      prismaMock.upgradeRequest.update.mockResolvedValue({
        id: 'req-manual',
        status: 'CANCELLED',
        paymentStatus: 'CANCELLED',
      });

      const res = await service.cancelUpgradeRequest('user-1', 'req-manual');

      expect(abaPaywayServiceMock.closeTransaction).not.toHaveBeenCalled();
      expect(prismaMock.upgradeRequest.update).toHaveBeenCalledWith({
        where: { id: 'req-manual' },
        data: {
          status: 'CANCELLED',
          paymentStatus: 'CANCELLED',
        },
      });
      expect(res.success).toBe(true);
    });

    it('throws NotFoundException if request does not exist or is already resolved', async () => {
      prismaMock.upgradeRequest.findFirst.mockResolvedValue(null);

      await expect(
        service.cancelUpgradeRequest('user-1', 'already-cancelled'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('status-guards on callbacks and verification', () => {
    it('verifyUpgradePayment returns CANCELLED and does not upgrade if request was cancelled', async () => {
      prismaMock.upgradeRequest.findFirst.mockResolvedValue({
        id: 'req-cancelled',
        userId: 'user-1',
        status: 'CANCELLED',
        requestedPlan: { name: 'Pro' },
      });

      const res = await service.verifyUpgradePayment('user-1', 'req-cancelled');

      expect(res.success).toBe(false);
      expect(res.status).toBe('CANCELLED');
      expect(res.upgraded).toBe(false);
      expect(abaPaywayServiceMock.checkTransaction).not.toHaveBeenCalled();
      expect(adminServiceMock.updateUserPlan).not.toHaveBeenCalled();
    });

    it('handleAbaPaymentSuccess ignores callback and rejects if request is already CANCELLED', async () => {
      prismaMock.upgradeRequest.findFirst.mockResolvedValue({
        id: 'req-cancelled',
        tranId: 'UPG999',
        status: 'CANCELLED',
        requestedPlan: { name: 'Pro' },
      });

      const res = await service.handleAbaPaymentSuccess('UPG999');

      expect(res.success).toBe(false);
      expect(res.message).toContain('CANCELLED');
      expect(adminServiceMock.updateUserPlan).not.toHaveBeenCalled();
      expect(prismaMock.upgradeRequest.update).not.toHaveBeenCalled();
    });
  });
});
