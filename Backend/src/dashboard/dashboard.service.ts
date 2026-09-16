import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { InvoiceService } from '../invoice/invoice.service.js';

export interface DayRevenue {
  date: string;
  label: string;
  totalUsd: number;
  totalKhr: number;
}

export interface TopSellingItem {
  id: string;
  name: string;
  quantitySold: number;
  totalRevenueUsd: number;
  categoryName: string;
  imageUrl: string;
}

export interface DashboardSummary {
  todayRevenueUsd: number;
  todayRevenueKhr: number;
  todayInvoiceCount: number;
  last7DaysRevenue: DayRevenue[];
  topItems: TopSellingItem[];
  totalMenuItems: number;
  totalCategories: number;
  recentInvoices: any[];
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invoiceService: InvoiceService,
  ) {}

  async getSummary(restaurantId: string): Promise<DashboardSummary> {
    const now = new Date();

    // ─── UTC+7 Date Calculation for Cambodia ──────────────────────────────────
    const utc7Time = now.getTime() + 7 * 60 * 60 * 1000;
    const utc7Date = new Date(utc7Time);
    const y = utc7Date.getUTCFullYear();
    const m = utc7Date.getUTCMonth();
    const d = utc7Date.getUTCDate();

    // Day boundaries in Cambodia (UTC+7) mapped to UTC:
    const todayStart = new Date(Date.UTC(y, m, d, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);
    const todayEnd = new Date(Date.UTC(y, m, d + 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);
    const sevenDaysAgoStart = new Date(Date.UTC(y, m, d - 6, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // ─── Initialize 7-day buckets (ensuring 0-sales days exist) ───────────────
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const daysMap = new Map<string, DayRevenue>();

    for (let i = 6; i >= 0; i--) {
      const dayUtc = new Date(Date.UTC(y, m, d - i, 0, 0, 0, 0));
      const yearStr = dayUtc.getUTCFullYear();
      const monthStr = String(dayUtc.getUTCMonth() + 1).padStart(2, '0');
      const dateStr = String(dayUtc.getUTCDate()).padStart(2, '0');
      const key = `${yearStr}-${monthStr}-${dateStr}`;

      const dayOfWeek = dayNames[dayUtc.getUTCDay()];
      const dayNum = dayUtc.getUTCDate();
      const label = i === 0 ? 'Today' : `${dayOfWeek} ${dayNum}`;

      daysMap.set(key, {
        date: key,
        label,
        totalUsd: 0,
        totalKhr: 0,
      });
    }

    // ─── Run Targeted Parallel Queries ────────────────────────────────────────
    const [
      invoices7Days,
      invoiceItems30Days,
      totalMenuItems,
      totalCategories,
      recentInvoicesRaw,
    ] = await Promise.all([
      // 1. Invoices for the last 7 days (including today)
      this.prisma.invoice.findMany({
        where: {
          restaurantId,
          createdAt: {
            gte: sevenDaysAgoStart,
            lt: todayEnd,
          },
        },
        select: {
          createdAt: true,
          totalUsd: true,
          totalKhr: true,
        },
      }),

      // 2. InvoiceItems for top 5 items (last 30 days)
      this.prisma.invoiceItem.findMany({
        where: {
          invoice: {
            restaurantId,
            createdAt: { gte: thirtyDaysAgo },
          },
        },
        select: {
          menuItemId: true,
          nameSnapshot: true,
          priceUsdSnapshot: true,
          quantity: true,
          lineTotalUsd: true,
          menuItem: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              priceUsd: true,
              category: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      }),

      // 3. Count total menu items
      this.prisma.menuItem.count({ where: { restaurantId } }),

      // 4. Count total categories
      this.prisma.category.count({ where: { restaurantId } }),

      // 5. Recent 5 invoices
      this.prisma.invoice.findMany({
        where: { restaurantId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          items: {
            include: {
              menuItem: true,
            },
          },
        },
      }),
    ]);

    // ─── Aggregate 7-day trend and today's stats ──────────────────────────────
    for (const inv of invoices7Days) {
      const invUtc7 = new Date(new Date(inv.createdAt).getTime() + 7 * 60 * 60 * 1000);
      const key = `${invUtc7.getUTCFullYear()}-${String(invUtc7.getUTCMonth() + 1).padStart(2, '0')}-${String(invUtc7.getUTCDate()).padStart(2, '0')}`;
      const bucket = daysMap.get(key);
      if (bucket) {
        bucket.totalUsd = Math.round((bucket.totalUsd + Number(inv.totalUsd)) * 100) / 100;
        bucket.totalKhr += inv.totalKhr;
      }
    }

    const last7DaysRevenue = Array.from(daysMap.values());

    // Filter today's invoices specifically within [todayStart, todayEnd)
    const todayInvoices = invoices7Days.filter((inv) => {
      const t = new Date(inv.createdAt).getTime();
      return t >= todayStart.getTime() && t < todayEnd.getTime();
    });

    const todayInvoiceCount = todayInvoices.length;
    const todayRevenueUsd =
      Math.round(todayInvoices.reduce((sum, inv) => sum + Number(inv.totalUsd), 0) * 100) / 100;
    const todayRevenueKhr = todayInvoices.reduce((sum, inv) => sum + inv.totalKhr, 0);

    // ─── Aggregate Top Selling Items (last 30 days) ───────────────────────────
    const itemMap = new Map<string, TopSellingItem>();

    for (const item of invoiceItems30Days) {
      const key = item.menuItemId || `snapshot:${item.nameSnapshot}`;
      const existing = itemMap.get(key);
      const name = item.menuItem?.name || item.nameSnapshot;
      const categoryName = item.menuItem?.category?.name || 'General';
      const imageUrl = item.menuItem?.imageUrl || '';
      const lineTotal = Number(item.lineTotalUsd);

      if (existing) {
        existing.quantitySold += item.quantity;
        existing.totalRevenueUsd =
          Math.round((existing.totalRevenueUsd + lineTotal) * 100) / 100;
      } else {
        itemMap.set(key, {
          id: item.menuItemId || key,
          name,
          quantitySold: item.quantity,
          totalRevenueUsd: Math.round(lineTotal * 100) / 100,
          categoryName,
          imageUrl,
        });
      }
    }

    const topItems = Array.from(itemMap.values())
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 5);

    // ─── Serialize Recent Invoices ────────────────────────────────────────────
    const recentInvoices = recentInvoicesRaw.map((inv) =>
      this.invoiceService.serializeInvoice(inv),
    );

    return {
      todayRevenueUsd,
      todayRevenueKhr,
      todayInvoiceCount,
      last7DaysRevenue,
      topItems,
      totalMenuItems,
      totalCategories,
      recentInvoices,
    };
  }
}
