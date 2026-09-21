import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { InvoiceController } from './invoice.controller.js';

describe('InvoiceController - Access Control', () => {
  let controller: InvoiceController;
  let invoiceServiceMock: any;

  beforeEach(() => {
    invoiceServiceMock = {
      getCatalog: vi.fn().mockResolvedValue({ categories: [], items: [] }),
      createInvoice: vi.fn(),
      getInvoices: vi.fn(),
      getInvoiceById: vi.fn(),
    };

    controller = new InvoiceController(invoiceServiceMock);
  });

  it('rejects ADMIN role users with ForbiddenException', async () => {
    const req = {
      user: {
        id: 'admin-1',
        role: 'ADMIN',
        restaurantId: 'rest-1',
      },
    } as any;

    await expect(controller.getCatalog(req)).rejects.toThrow(ForbiddenException);
    await expect(controller.getCatalog(req)).rejects.toThrow(
      'Admin users cannot access restaurant features.',
    );
    expect(invoiceServiceMock.getCatalog).not.toHaveBeenCalled();
  });

  it('rejects users without a restaurantId with ForbiddenException', async () => {
    const req = {
      user: {
        id: 'user-1',
        role: 'USER',
        restaurantId: null,
      },
    } as any;

    await expect(controller.getCatalog(req)).rejects.toThrow(ForbiddenException);
    await expect(controller.getCatalog(req)).rejects.toThrow(
      'No restaurant associated with this user.',
    );
  });

  it('allows USER role with valid restaurantId and default/active plan', async () => {
    const req = {
      user: {
        id: 'user-1',
        role: 'USER',
        restaurantId: 'rest-123',
        plan: { id: 'plan-grow', name: 'Grow', hasInvoicing: true },
      },
    } as any;

    const result = await controller.getCatalog(req);
    expect(invoiceServiceMock.getCatalog).toHaveBeenCalledWith('rest-123');
    expect(result).toEqual({ categories: [], items: [] });
  });

  it('rejects USER with ForbiddenException when plan has hasInvoicing = false', async () => {
    const req = {
      user: {
        id: 'user-starter',
        role: 'USER',
        restaurantId: 'rest-starter',
        plan: { id: 'plan-starter', name: 'Starter', hasInvoicing: false },
      },
    } as any;

    await expect(controller.getCatalog(req)).rejects.toThrow(ForbiddenException);
    await expect(controller.getCatalog(req)).rejects.toThrow(
      'Invoicing is not included in your current plan. Upgrade to Grow to unlock.',
    );
    expect(invoiceServiceMock.getCatalog).not.toHaveBeenCalled();
  });
});
