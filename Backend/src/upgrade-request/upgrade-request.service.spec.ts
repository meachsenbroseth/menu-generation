import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UpgradeRequestService } from './upgrade-request.service.js';
import { BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';

describe('UpgradeRequestService', () => {
  let service: UpgradeRequestService;
  let prismaMock: any;
  let adminServiceMock: any;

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

    service = new UpgradeRequestService(prismaMock, adminServiceMock);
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
        data: { status: 'APPROVED' },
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
});
