import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService', () => {
  let service: DashboardService;
  let prismaMock: any;
  let invoiceServiceMock: any;

  beforeEach(() => {
    prismaMock = {
      invoice: {
        findMany: vi.fn(),
      },
      invoiceItem: {
        findMany: vi.fn(),
      },
      menuItem: {
        count: vi.fn(),
      },
      category: {
        count: vi.fn(),
      },
    };

    invoiceServiceMock = {
      serializeInvoice: vi.fn((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        totalUsd: Number(inv.totalUsd),
        totalKhr: inv.totalKhr,
        paymentMethod: inv.paymentMethod,
        createdAt: inv.createdAt,
      })),
    };

    service = new DashboardService(prismaMock, invoiceServiceMock);
  });

  it('aggregates summary correctly for UTC+7 day boundaries and 7-day trend', async () => {
    const restaurantId = 'rest-123';
    const now = new Date();

    // Mock 7-day invoices
    prismaMock.invoice.findMany
      .mockResolvedValueOnce([
        {
          createdAt: now.toISOString(),
          totalUsd: 25.5,
          totalKhr: 102000,
        },
        {
          createdAt: now.toISOString(),
          totalUsd: 14.5,
          totalKhr: 58000,
        },
      ])
      // Mock recent 5 invoices
      .mockResolvedValueOnce([
        {
          id: 'inv-1',
          invoiceNumber: 'POS-0001',
          totalUsd: 25.5,
          totalKhr: 102000,
          paymentMethod: 'khqr',
          createdAt: now.toISOString(),
          items: [],
        },
      ]);

    // Mock 30-day invoice items
    prismaMock.invoiceItem.findMany.mockResolvedValueOnce([
      {
        menuItemId: 'item-1',
        nameSnapshot: 'Beef Lok Lak',
        priceUsdSnapshot: 6.5,
        quantity: 10,
        lineTotalUsd: 65,
        menuItem: {
          id: 'item-1',
          name: 'Beef Lok Lak',
          imageUrl: 'https://example.com/loklak.jpg',
          priceUsd: 6.5,
          category: { name: 'Main Course' },
        },
      },
      {
        menuItemId: null, // deleted item
        nameSnapshot: 'Deleted Fish Amok',
        priceUsdSnapshot: 7.0,
        quantity: 5,
        lineTotalUsd: 35,
        menuItem: null,
      },
    ]);

    prismaMock.menuItem.count.mockResolvedValueOnce(18);
    prismaMock.category.count.mockResolvedValueOnce(4);

    const summary = await service.getSummary(restaurantId);

    // Verify today's totals
    expect(summary.todayRevenueUsd).toBe(40);
    expect(summary.todayRevenueKhr).toBe(160000);
    expect(summary.todayInvoiceCount).toBe(2);

    // Verify 7-day revenue trend contains exactly 7 items
    expect(summary.last7DaysRevenue).toHaveLength(7);
    const todayBucket = summary.last7DaysRevenue[6];
    expect(todayBucket.label).toBe('Today');
    expect(todayBucket.totalUsd).toBe(40);
    expect(todayBucket.totalKhr).toBe(160000);

    // Verify top items (ordered by quantitySold desc)
    expect(summary.topItems).toHaveLength(2);
    expect(summary.topItems[0]).toEqual({
      id: 'item-1',
      name: 'Beef Lok Lak',
      quantitySold: 10,
      totalRevenueUsd: 65,
      categoryName: 'Main Course',
      imageUrl: 'https://example.com/loklak.jpg',
    });
    // Check fallback to nameSnapshot for deleted item
    expect(summary.topItems[1]).toEqual({
      id: 'snapshot:Deleted Fish Amok',
      name: 'Deleted Fish Amok',
      quantitySold: 5,
      totalRevenueUsd: 35,
      categoryName: 'General',
      imageUrl: '',
    });

    // Verify counts
    expect(summary.totalMenuItems).toBe(18);
    expect(summary.totalCategories).toBe(4);

    // Verify recent invoices
    expect(summary.recentInvoices).toHaveLength(1);
    expect(summary.recentInvoices[0].invoiceNumber).toBe('POS-0001');
    expect(invoiceServiceMock.serializeInvoice).toHaveBeenCalled();
  });

  it('handles empty database state with zeroes and empty arrays without throwing', async () => {
    prismaMock.invoice.findMany
      .mockResolvedValueOnce([]) // 7-day invoices
      .mockResolvedValueOnce([]); // recent invoices
    prismaMock.invoiceItem.findMany.mockResolvedValueOnce([]);
    prismaMock.menuItem.count.mockResolvedValueOnce(0);
    prismaMock.category.count.mockResolvedValueOnce(0);

    const summary = await service.getSummary('empty-rest');

    expect(summary.todayRevenueUsd).toBe(0);
    expect(summary.todayRevenueKhr).toBe(0);
    expect(summary.todayInvoiceCount).toBe(0);
    expect(summary.last7DaysRevenue).toHaveLength(7);
    expect(summary.topItems).toEqual([]);
    expect(summary.totalMenuItems).toBe(0);
    expect(summary.totalCategories).toBe(0);
    expect(summary.recentInvoices).toEqual([]);
  });
});
