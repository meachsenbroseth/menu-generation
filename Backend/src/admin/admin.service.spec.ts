import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminService } from './admin.service.js';
import { NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { RoleDtoEnum } from './dto/create-user.dto.js';

describe('AdminService', () => {
  let service: AdminService;
  let prismaMock: any;
  let authServiceMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        count: vi.fn(),
        findMany: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      plan: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
      },
      restaurant: {
        count: vi.fn(),
        create: vi.fn(),
      },
      invoice: {
        count: vi.fn(),
      },
      refreshToken: {
        updateMany: vi.fn(),
      },
      client: {
        $transaction: vi.fn(async (callback) => {
          if (Array.isArray(callback)) {
            return Promise.all(callback);
          }
          return callback(prismaMock);
        }),
      },
    };

    authServiceMock = {
      hashPassword: vi.fn(async (p: string) => `hashed_${p}`),
    };

    service = new AdminService(prismaMock, authServiceMock);
  });

  describe('getSummary', () => {
    it('returns aggregated platform statistics scoped to role USER and plan breakdown', async () => {
      prismaMock.user.count
        .mockResolvedValueOnce(45) // totalUsers
        .mockResolvedValueOnce(12) // newSignupsThisWeek
        .mockResolvedValueOnce(42) // activeUsers
        .mockResolvedValueOnce(3); // suspendedUsers

      prismaMock.restaurant.count.mockResolvedValueOnce(40);
      prismaMock.invoice.count.mockResolvedValueOnce(150);
      prismaMock.plan.findMany.mockResolvedValueOnce([
        { id: 'plan-1', name: 'Starter', price: 0, _count: { users: 35 } },
        { id: 'plan-2', name: 'Grow', price: 19, _count: { users: 10 } },
      ]);

      const summary = await service.getSummary();

      expect(summary.totalUsers).toBe(45);
      expect(summary.newSignupsThisWeek).toBe(12);
      expect(summary.activeUsers).toBe(42);
      expect(summary.suspendedUsers).toBe(3);
      expect(summary.totalRestaurants).toBe(40);
      expect(summary.totalInvoices).toBe(150);
      expect(summary.plansBreakdown).toHaveLength(2);
      expect(summary.plansBreakdown[0].name).toBe('Starter');
      expect(summary.plansBreakdown[1].price).toBe(19);

      // Verify role USER scoping
      expect(prismaMock.user.count).toHaveBeenNthCalledWith(1, {
        where: { deletedAt: null, role: 'USER' },
      });
      expect(prismaMock.user.count).toHaveBeenNthCalledWith(3, {
        where: { deletedAt: null, role: 'USER', status: 'ACTIVE' },
      });
      expect(prismaMock.user.count).toHaveBeenNthCalledWith(4, {
        where: { deletedAt: null, role: 'USER', status: 'SUSPENDED' },
      });
    });
  });

  describe('getUsers', () => {
    it('returns paginated users excluding admins with formatted plan and restaurant info', async () => {
      prismaMock.user.count.mockResolvedValue(1);
      prismaMock.user.findMany.mockResolvedValue([
        {
          id: 'user-1',
          name: 'Seth Owner',
          email: 'seth@gmail.com',
          role: 'USER',
          status: 'ACTIVE',
          phone: '012345678',
          avatar: null,
          createdAt: new Date('2026-09-01'),
          updatedAt: new Date('2026-09-10'),
          plan: { id: 'p1', name: 'Grow', price: 19 },
          restaurant: { id: 'r1', name: 'Seth Cafe', slug: 'seth-cafe' },
        },
      ]);

      const res = await service.getUsers({ page: 1, limit: 10 });

      expect(res.total).toBe(1);
      expect(res.users).toHaveLength(1);
      expect(res.users[0].plan.name).toBe('Grow');
      expect(res.users[0].plan.price).toBe(19);
      expect(res.users[0].restaurant?.slug).toBe('seth-cafe');

      expect(prismaMock.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            deletedAt: null,
            role: 'USER',
          }),
        }),
      );
    });

    it('applies search and status filters on top of role USER filter', async () => {
      prismaMock.user.count.mockResolvedValue(0);
      prismaMock.user.findMany.mockResolvedValue([]);

      await service.getUsers({ page: 1, limit: 10, search: 'cafe', status: 'ACTIVE' });

      expect(prismaMock.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            deletedAt: null,
            role: 'USER',
            status: 'ACTIVE',
            OR: expect.any(Array),
          }),
        }),
      );
    });
  });

  describe('getUserById', () => {
    it('returns user details when found', async () => {
      prismaMock.user.findFirst.mockResolvedValue({
        id: 'u-1',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
        status: 'ACTIVE',
        plan: { id: 'p1', name: 'Starter', price: 0, description: 'Free plan' },
        restaurant: {
          id: 'r-1',
          name: 'Alice Kitchen',
          slug: 'alice-kitchen',
          _count: { categories: 4, menuItems: 20, invoices: 10 },
          invoices: [],
        },
      });

      const user = await service.getUserById('u-1');
      expect(user.id).toBe('u-1');
      expect(user.restaurant.slug).toBe('alice-kitchen');
    });

    it('throws NotFoundException when user does not exist', async () => {
      prismaMock.user.findFirst.mockResolvedValue(null);

      await expect(service.getUserById('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateUserPlan', () => {
    it('updates user plan successfully for non-admin user', async () => {
      prismaMock.user.findFirst.mockResolvedValue({ id: 'u-1', role: 'USER' });
      prismaMock.plan.findFirst.mockResolvedValue({ id: 'p-grow', name: 'Grow', price: 19 });
      prismaMock.user.update.mockResolvedValue({
        id: 'u-1',
        name: 'Seth',
        email: 'seth@gmail.com',
        role: 'USER',
        status: 'ACTIVE',
        plan: { id: 'p-grow', name: 'Grow', price: 19 },
      });

      const res = await service.updateUserPlan('u-1', { planName: 'Grow' });
      expect(res.plan.name).toBe('Grow');
      expect(res.plan.price).toBe(19);
    });

    it('throws BadRequestException if target user has role ADMIN', async () => {
      prismaMock.user.findFirst.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });

      await expect(
        service.updateUserPlan('admin-1', { planName: 'Grow' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if plan not found', async () => {
      prismaMock.user.findFirst.mockResolvedValue({ id: 'u-1', role: 'USER' });
      prismaMock.plan.findFirst.mockResolvedValue(null);

      await expect(service.updateUserPlan('u-1', { planName: 'Unknown' })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('updateUserStatus', () => {
    it('suspends user and revokes refresh tokens for non-admin user', async () => {
      prismaMock.user.findFirst.mockResolvedValue({ id: 'u-1', role: 'USER', status: 'ACTIVE' });
      prismaMock.user.update.mockResolvedValue({
        id: 'u-1',
        name: 'Seth',
        email: 'seth@gmail.com',
        role: 'USER',
        status: 'SUSPENDED',
        plan: null,
      });

      const res = await service.updateUserStatus('u-1', { status: 'SUSPENDED' as any });
      expect(res.status).toBe('SUSPENDED');
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u-1', revokedAt: null },
        data: expect.objectContaining({ revokedAt: expect.any(Date) }),
      });
    });

    it('throws BadRequestException if target user has role ADMIN', async () => {
      prismaMock.user.findFirst.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });

      await expect(
        service.updateUserStatus('admin-1', { status: 'SUSPENDED' as any }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteUser', () => {
    it('soft deletes user and revokes refresh tokens for non-admin user', async () => {
      prismaMock.user.findFirst.mockResolvedValue({ id: 'u-1', role: 'USER' });
      prismaMock.user.update.mockResolvedValue({ id: 'u-1' });
      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 2 });

      const res = await service.deleteUser('u-1');
      expect(res.message).toBe('User deleted successfully.');
      expect(prismaMock.client.$transaction).toHaveBeenCalled();
    });

    it('throws BadRequestException if target user has role ADMIN', async () => {
      prismaMock.user.findFirst.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });

      await expect(service.deleteUser('admin-1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('createUser', () => {
    it('creates a USER without restaurant and assigns Starter plan', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.plan.findUnique.mockResolvedValue({ id: 'plan-starter', name: 'Starter', price: 0 });
      prismaMock.user.create.mockResolvedValue({
        id: 'new-u1',
        name: 'New User',
        email: 'new@example.com',
        role: 'USER',
        status: 'ACTIVE',
        phone: null,
        avatar: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const res = await service.createUser({
        name: 'New User',
        email: 'new@example.com',
        password: 'password123',
        role: RoleDtoEnum.USER,
      });

      expect(res.id).toBe('new-u1');
      expect(res.role).toBe('USER');
      expect(res.plan.name).toBe('Starter');
      expect(authServiceMock.hashPassword).toHaveBeenCalledWith('password123');
      expect(prismaMock.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'new@example.com',
            role: 'USER',
            planId: 'plan-starter',
          }),
        }),
      );
    });

    it('creates an ADMIN user with plan None and no restaurant', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        id: 'admin-u2',
        name: 'New Admin',
        email: 'admin2@example.com',
        role: 'ADMIN',
        status: 'ACTIVE',
        phone: null,
        avatar: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const res = await service.createUser({
        name: 'New Admin',
        email: 'admin2@example.com',
        password: 'adminpassword',
        role: RoleDtoEnum.ADMIN,
      });

      expect(res.id).toBe('admin-u2');
      expect(res.role).toBe('ADMIN');
      expect(res.plan.name).toBe('None');
      expect(prismaMock.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'admin2@example.com',
            role: 'ADMIN',
          }),
        }),
      );
    });

    it('creates a USER with restaurant in interactive transaction', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.plan.findUnique.mockResolvedValue({ id: 'plan-starter', name: 'Starter', price: 0 });
      prismaMock.restaurant.count.mockResolvedValue(0);

      const txUser = {
        id: 'u-with-resto',
        name: 'Resto Owner',
        email: 'owner@example.com',
        role: 'USER',
        status: 'ACTIVE',
        restaurantId: 'resto-1',
        phone: null,
        avatar: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const txResto = {
        id: 'resto-1',
        name: 'Phnom Penh Diner',
        slug: 'phnom-penh-diner',
      };

      prismaMock.client.$transaction = vi.fn(async (cb) => {
        const txMock = {
          user: {
            create: vi.fn().mockResolvedValue(txUser),
            update: vi.fn().mockResolvedValue(txUser),
          },
          restaurant: {
            create: vi.fn().mockResolvedValue(txResto),
          },
        };
        return cb(txMock);
      });

      const res = await service.createUser({
        name: 'Resto Owner',
        email: 'owner@example.com',
        password: 'password123',
        role: RoleDtoEnum.USER,
        restaurantName: 'Phnom Penh Diner',
      });

      expect(res.id).toBe('u-with-resto');
      expect(res.restaurant?.slug).toBe('phnom-penh-diner');
    });

    it('throws ConflictException if email already in use', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'existing-id' });

      await expect(
        service.createUser({
          name: 'Existing',
          email: 'dup@example.com',
          password: 'password123',
          role: RoleDtoEnum.USER,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateUserRole', () => {
    it('blocks admin from demoting/removing their own role', async () => {
      await expect(
        service.updateUserRole('admin-1', 'admin-1', { role: RoleDtoEnum.USER }),
      ).rejects.toThrow(BadRequestException);
    });

    it('promotes USER to ADMIN, clears planId, and revokes refresh tokens', async () => {
      prismaMock.user.findFirst.mockResolvedValue({
        id: 'u-1',
        role: 'USER',
        deletedAt: null,
        planId: 'plan-1',
      });
      prismaMock.user.update.mockResolvedValue({
        id: 'u-1',
        name: 'Seth',
        email: 'seth@example.com',
        role: 'ADMIN',
        status: 'ACTIVE',
        plan: null,
        restaurant: null,
      });

      const res = await service.updateUserRole('current-admin', 'u-1', {
        role: RoleDtoEnum.ADMIN,
      });

      expect(res.role).toBe('ADMIN');
      expect(prismaMock.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'u-1' },
          data: { role: 'ADMIN', planId: null },
        }),
      );
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u-1', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('demotes ADMIN to USER, assigns Starter plan, and revokes refresh tokens', async () => {
      prismaMock.user.findFirst.mockResolvedValue({
        id: 'u-2',
        role: 'ADMIN',
        deletedAt: null,
        planId: null,
      });
      prismaMock.plan.findUnique.mockResolvedValue({ id: 'plan-starter', name: 'Starter', price: 0 });
      prismaMock.user.update.mockResolvedValue({
        id: 'u-2',
        name: 'Ex-Admin',
        email: 'exadmin@example.com',
        role: 'USER',
        status: 'ACTIVE',
        plan: { id: 'plan-starter', name: 'Starter', price: 0 },
        restaurant: null,
      });

      const res = await service.updateUserRole('current-admin', 'u-2', {
        role: RoleDtoEnum.USER,
      });

      expect(res.role).toBe('USER');
      expect(prismaMock.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'u-2' },
          data: { role: 'USER', planId: 'plan-starter' },
        }),
      );
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u-2', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('throws NotFoundException if target user does not exist', async () => {
      prismaMock.user.findFirst.mockResolvedValue(null);

      await expect(
        service.updateUserRole('current-admin', 'non-existent', { role: RoleDtoEnum.ADMIN }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateUser', () => {
    it('updates user name, email, and phone', async () => {
      prismaMock.user.findFirst.mockResolvedValue({
        id: 'u-1',
        name: 'Old Name',
        email: 'old@example.com',
        phone: null,
      });
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.update.mockResolvedValue({
        id: 'u-1',
        name: 'New Name',
        email: 'newemail@example.com',
        phone: '012345678',
        role: 'USER',
        status: 'ACTIVE',
        avatar: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        plan: { id: 'p1', name: 'Starter', price: 0 },
        restaurant: null,
      });

      const res = await service.updateUser('u-1', {
        name: 'New Name',
        email: 'newemail@example.com',
        phone: '012345678',
      });

      expect(res.name).toBe('New Name');
      expect(res.email).toBe('newemail@example.com');
      expect(res.phone).toBe('012345678');
    });

    it('throws ConflictException if updated email is already in use by another user', async () => {
      prismaMock.user.findFirst.mockResolvedValue({
        id: 'u-1',
        email: 'old@example.com',
      });
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'other-user',
        email: 'taken@example.com',
      });

      await expect(
        service.updateUser('u-1', { email: 'taken@example.com' }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException if user not found', async () => {
      prismaMock.user.findFirst.mockResolvedValue(null);

      await expect(
        service.updateUser('missing-user', { name: 'Something' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
