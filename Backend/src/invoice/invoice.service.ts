import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateInvoiceDto } from './dto/create-invoice.dto.js';

@Injectable()
export class InvoiceService {
  constructor(private readonly prisma: PrismaService) {}

  public serializeInvoice(invoice: any) {
    const subtotalKhr = invoice.subtotalKhr;
    const taxKhr = invoice.taxKhr ?? 0;
    const totalKhr = invoice.totalKhr;
    const roundingAdjustment = totalKhr - (subtotalKhr + taxKhr);

    const createdAtDate = new Date(invoice.createdAt);
    const dateStr = createdAtDate.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const items = (invoice.items || []).map((item: any) => {
      const priceUsd = Number(item.priceUsdSnapshot);
      const priceKhr = Math.round(priceUsd * 4000);
      return {
        id: item.id,
        invoiceId: item.invoiceId,
        menuItemId: item.menuItemId,
        name: item.nameSnapshot,
        nameSnapshot: item.nameSnapshot,
        priceUsd,
        priceUsdSnapshot: priceUsd,
        priceKhr,
        quantity: item.quantity,
        qty: item.quantity, // alias for frontend LineItem
        lineTotalUsd: Number(item.lineTotalUsd),
        lineTotalKhr: item.quantity * priceKhr,
        image: item.menuItem?.imageUrl || '',
        category: item.menuItem?.categoryId || '',
      };
    });

    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      invoiceNo: invoice.invoiceNumber, // alias for PosReceiptView
      restaurantId: invoice.restaurantId,
      restaurantNameSnapshot: invoice.restaurantNameSnapshot ?? null,
      restaurantAddressSnapshot: invoice.restaurantAddressSnapshot ?? null,
      restaurantPhoneSnapshot: invoice.restaurantPhoneSnapshot ?? null,
      restaurantTaxIdSnapshot: invoice.restaurantTaxIdSnapshot ?? null,
      subtotalUsd: Number(invoice.subtotalUsd),
      taxUsd: invoice.taxUsd != null ? Number(invoice.taxUsd) : 0,
      totalUsd: Number(invoice.totalUsd),
      subtotalKhr,
      taxKhr,
      totalKhr,
      payableTotal: totalKhr, // alias for PosReceiptView
      roundingAdjustment,
      paymentMethod: invoice.paymentMethod,
      status: invoice.status,
      tableNumber: invoice.tableNumber ?? '',
      serverName: invoice.serverName ?? '',
      createdAt: invoice.createdAt,
      date: dateStr, // alias for PosReceiptView
      items,
      lineItems: items, // alias for PosReceiptView
    };
  }

  async getCatalog(restaurantId: string) {
    const categories = await this.prisma.category.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          where: { isAvailable: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    const flattenedItems: any[] = [];

    const formattedCategories = categories.map((cat) => {
      const catItems = cat.items.map((item) => {
        const priceUsd = Number(item.priceUsd);
        const priceKhr = Math.round(priceUsd * 4000);
        const formattedItem = {
          id: item.id,
          name: item.name,
          description: item.description ?? '',
          priceUsd,
          priceKhr,
          imageUrl: item.imageUrl ?? null,
          image: item.imageUrl || '',
          isAvailable: item.isAvailable,
          inStock: item.inStock,
          sortOrder: item.sortOrder,
          categoryId: cat.id,
          category: cat.name, // Human readable category name for grouping & badge
          restaurantId: item.restaurantId,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
        };
        flattenedItems.push(formattedItem);
        return formattedItem;
      });

      return {
        id: cat.id,
        name: cat.name,
        sortOrder: cat.sortOrder,
        restaurantId: cat.restaurantId,
        createdAt: cat.createdAt,
        updatedAt: cat.updatedAt,
        items: catItems,
      };
    });

    return {
      categories: formattedCategories,
      items: flattenedItems,
    };
  }

  async createInvoice(restaurantId: string, dto: CreateInvoiceDto) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: { owner: { include: { plan: true } } },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found.');
    }

    if (restaurant.owner?.plan && restaurant.owner.plan.hasInvoicing === false) {
      throw new ForbiddenException('Invoicing is not included in your current plan. Upgrade to Grow to unlock.');
    }

    const prefix = restaurant.invoicePrefix?.trim() || 'POS';

    const menuItemIds = Array.from(new Set(dto.items.map((i) => i.menuItemId)));
    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        id: { in: menuItemIds },
        restaurantId,
      },
    });

    if (menuItems.length !== menuItemIds.length) {
      throw new BadRequestException(
        'One or more menu items do not exist or belong to another restaurant.',
      );
    }

    const itemMap = new Map(menuItems.map((i) => [i.id, i]));

    for (const item of menuItems) {
      if (!item.isAvailable) {
        throw new BadRequestException(
          `Menu item "${item.name}" is currently unavailable.`,
        );
      }

      if (item.inStock === false) {
        throw new BadRequestException(
          `Menu item "${item.name}" is out of stock.`,
        );
      }
    }

    let subtotalUsd = 0;
    let subtotalKhr = 0;

    const preparedItems: Array<{
      menuItemId: string;
      nameSnapshot: string;
      priceUsdSnapshot: number;
      quantity: number;
      lineTotalUsd: number;
    }> = [];

    for (const cartItem of dto.items) {
      const menuItem = itemMap.get(cartItem.menuItemId)!;
      const priceUsd = Number(menuItem.priceUsd);
      const lineTotalUsd = Number((priceUsd * cartItem.quantity).toFixed(2));
      const priceKhr = Math.round(priceUsd * 4000);
      const lineTotalKhr = priceKhr * cartItem.quantity;

      subtotalUsd += lineTotalUsd;
      subtotalKhr += lineTotalKhr;

      preparedItems.push({
        menuItemId: menuItem.id,
        nameSnapshot: menuItem.name,
        priceUsdSnapshot: priceUsd,
        quantity: cartItem.quantity,
        lineTotalUsd,
      });
    }

    subtotalUsd = Number(subtotalUsd.toFixed(2));
    const totalUsd = subtotalUsd;

    const rawTotalKhr = subtotalKhr;
    const totalKhr = Math.round(rawTotalKhr / 100) * 100;

    const created = await this.prisma.$transaction(async (tx) => {
      const lastInvoice = await tx.invoice.findFirst({
        where: { restaurantId },
        orderBy: { createdAt: 'desc' },
        select: { invoiceNumber: true },
      });

      let nextSeq = 1;
      if (lastInvoice?.invoiceNumber) {
        const match = lastInvoice.invoiceNumber.match(/(\d+)$/);
        if (match) {
          nextSeq = parseInt(match[1], 10) + 1;
        }
      }

      let invoiceNumber = `${prefix}-${String(nextSeq).padStart(4, '0')}`;
      while (await tx.invoice.findUnique({ where: { invoiceNumber } })) {
        nextSeq++;
        invoiceNumber = `${prefix}-${String(nextSeq).padStart(4, '0')}`;
      }

      return tx.invoice.create({
        data: {
          invoiceNumber,
          restaurantId,
          subtotalUsd,
          taxUsd: null,
          totalUsd,
          subtotalKhr,
          taxKhr: null,
          totalKhr,
          paymentMethod: dto.paymentMethod.toLowerCase(),
          status: 'completed',
          tableNumber: dto.tableNumber?.trim() || null,
          serverName: dto.serverName?.trim() || null,
          restaurantNameSnapshot: restaurant.name,
          restaurantAddressSnapshot: restaurant.address ?? null,
          restaurantPhoneSnapshot: restaurant.owner?.phone ?? null,
          restaurantTaxIdSnapshot: restaurant.taxId ?? null,
          items: {
            create: preparedItems.map((pi) => ({
              menuItemId: pi.menuItemId,
              nameSnapshot: pi.nameSnapshot,
              priceUsdSnapshot: pi.priceUsdSnapshot,
              quantity: pi.quantity,
              lineTotalUsd: pi.lineTotalUsd,
            })),
          },
        },
        include: {
          items: {
            include: {
              menuItem: true,
            },
          },
        },
      });
    });

    return this.serializeInvoice(created);
  }

  async getInvoices(restaurantId: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    return invoices.map((inv) => this.serializeInvoice(inv));
  }

  async getInvoiceById(restaurantId: string, id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    if (!invoice || invoice.restaurantId !== restaurantId) {
      throw new NotFoundException('Invoice not found.');
    }

    return this.serializeInvoice(invoice);
  }
}
