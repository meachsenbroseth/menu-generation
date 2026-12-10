import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InvoiceService } from './invoice.service.js';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';

describe('InvoiceService', () => {
  let service: InvoiceService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      restaurant: {
        findUnique: vi.fn(),
      },
      category: {
        findMany: vi.fn(),
      },
      menuItem: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
      invoice: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
      },
      $transaction: vi.fn(async (callback) => {
        return callback(prismaMock);
      }),
    };

    service = new InvoiceService(prismaMock);
  });

  describe('getCatalog', () => {
    it('returns categories and flattened available items with human-readable category name', async () => {
      prismaMock.category.findMany.mockResolvedValue([
        {
          id: 'cat_1',
          name: 'Drinks',
          sortOrder: 1,
          restaurantId: 'rest_1',
          createdAt: new Date(),
          updatedAt: new Date(),
          items: [
            {
              id: 'item_1',
              name: 'Iced Coffee',
              description: 'Cold brew',
              priceUsd: 2.0,
              imageUrl: 'https://example.com/coffee.png',
              isAvailable: true,
              sortOrder: 0,
              categoryId: 'cat_1',
              restaurantId: 'rest_1',
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          ],
        },
      ]);

      const result = await service.getCatalog('rest_1');

      expect(prismaMock.category.findMany).toHaveBeenCalledWith({
        where: { restaurantId: 'rest_1' },
        orderBy: { sortOrder: 'asc' },
        include: {
          items: {
            where: { isAvailable: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
      });

      expect(result.categories).toHaveLength(1);
      expect(result.categories[0].name).toBe('Drinks');
      expect(result.categories[0].items[0].priceKhr).toBe(8000);
      expect(result.categories[0].items[0].category).toBe('Drinks');

      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe('item_1');
      expect(result.items[0].category).toBe('Drinks');
      expect(result.items[0].priceKhr).toBe(8000);
    });
  });

  describe('createInvoice', () => {
    it('throws NotFoundException if restaurant does not exist', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue(null);

      await expect(
        service.createInvoice('rest_1', {
          items: [{ menuItemId: 'item_1', quantity: 2 }],
          paymentMethod: 'khqr',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException if restaurant owner plan has hasInvoicing = false', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue({
        id: 'rest_1',
        invoicePrefix: 'POS',
        owner: {
          id: 'owner_1',
          plan: {
            id: 'plan_starter',
            name: 'Starter',
            hasInvoicing: false,
          },
        },
      });

      await expect(
        service.createInvoice('rest_1', {
          items: [{ menuItemId: 'item_1', quantity: 1 }],
          paymentMethod: 'cash',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException if any menu item is missing', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue({
        id: 'rest_1',
        invoicePrefix: 'POS',
      });
      prismaMock.menuItem.findMany.mockResolvedValue([]);

      await expect(
        service.createInvoice('rest_1', {
          items: [{ menuItemId: 'item_nonexistent', quantity: 1 }],
          paymentMethod: 'cash',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if an item is unavailable', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue({
        id: 'rest_1',
        invoicePrefix: 'POS',
      });
      prismaMock.menuItem.findMany.mockResolvedValue([
        {
          id: 'item_1',
          name: 'Sold Out Drink',
          priceUsd: 2.0,
          isAvailable: false,
          restaurantId: 'rest_1',
        },
      ]);

      await expect(
        service.createInvoice('rest_1', {
          items: [{ menuItemId: 'item_1', quantity: 1 }],
          paymentMethod: 'cash',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if an item is out of stock', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue({
        id: 'rest_1',
        invoicePrefix: 'POS',
      });
      prismaMock.menuItem.findMany.mockResolvedValue([
        {
          id: 'item_1',
          name: 'Sold Out Dish',
          priceUsd: 3.5,
          isAvailable: true,
          inStock: false,
          restaurantId: 'rest_1',
        },
      ]);

      await expect(
        service.createInvoice('rest_1', {
          items: [{ menuItemId: 'item_1', quantity: 1 }],
          paymentMethod: 'cash',
        }),
      ).rejects.toThrow('Menu item "Sold Out Dish" is out of stock.');
      expect(prismaMock.invoice.create).not.toHaveBeenCalled();
    });

    it('calculates totals without tax, generates invoiceNumber POS-0001, and creates invoice', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue({
        id: 'rest_1',
        name: 'Mekong Kitchen',
        address: 'St 240, Phnom Penh',
        taxId: 'TIN-12345',
        invoicePrefix: 'POS',
        owner: { phone: '+85512345678' },
      });

      prismaMock.menuItem.findMany.mockResolvedValue([
        {
          id: 'item_1',
          name: 'Lok Lak',
          priceUsd: 7.5,
          isAvailable: true,
          restaurantId: 'rest_1',
        },
      ]);

      prismaMock.invoice.findFirst.mockResolvedValue(null);
      prismaMock.invoice.findUnique.mockResolvedValue(null);

      const mockCreated = {
        id: 'inv_1',
        invoiceNumber: 'POS-0001',
        restaurantId: 'rest_1',
        restaurantNameSnapshot: 'Mekong Kitchen',
        restaurantAddressSnapshot: 'St 240, Phnom Penh',
        restaurantPhoneSnapshot: '+85512345678',
        restaurantTaxIdSnapshot: 'TIN-12345',
        subtotalUsd: 15.0,
        taxUsd: null,
        totalUsd: 15.0,
        subtotalKhr: 60000,
        taxKhr: null,
        totalKhr: 60000,
        paymentMethod: 'khqr',
        status: 'completed',
        tableNumber: 'Table 4',
        serverName: 'Dara',
        createdAt: new Date('2026-09-14T10:00:00Z'),
        items: [
          {
            id: 'inv_item_1',
            invoiceId: 'inv_1',
            menuItemId: 'item_1',
            nameSnapshot: 'Lok Lak',
            priceUsdSnapshot: 7.5,
            quantity: 2,
            lineTotalUsd: 15.0,
            menuItem: { imageUrl: 'https://example.com/loklak.jpg' },
          },
        ],
      };

      prismaMock.invoice.create.mockResolvedValue(mockCreated);

      const result = await service.createInvoice('rest_1', {
        items: [{ menuItemId: 'item_1', quantity: 2 }],
        paymentMethod: 'KHQR',
        tableNumber: 'Table 4',
        serverName: 'Dara',
      });

      expect(prismaMock.invoice.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            invoiceNumber: 'POS-0001',
            restaurantId: 'rest_1',
            restaurantNameSnapshot: 'Mekong Kitchen',
            restaurantAddressSnapshot: 'St 240, Phnom Penh',
            restaurantPhoneSnapshot: '+85512345678',
            restaurantTaxIdSnapshot: 'TIN-12345',
            subtotalUsd: 15.0,
            taxUsd: null,
            totalUsd: 15.0,
            subtotalKhr: 60000,
            taxKhr: null,
            totalKhr: 60000,
            paymentMethod: 'khqr',
            tableNumber: 'Table 4',
            serverName: 'Dara',
          }),
        }),
      );

      expect(result.invoiceNumber).toBe('POS-0001');
      expect(result.invoiceNo).toBe('POS-0001');
      expect(result.restaurantNameSnapshot).toBe('Mekong Kitchen');
      expect(result.restaurantAddressSnapshot).toBe('St 240, Phnom Penh');
      expect(result.restaurantPhoneSnapshot).toBe('+85512345678');
      expect(result.restaurantTaxIdSnapshot).toBe('TIN-12345');
      expect(result.payableTotal).toBe(60000);
      expect(result.roundingAdjustment).toBe(0);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].qty).toBe(2);
      expect(result.items[0].priceKhr).toBe(30000);
    });

    it('increments sequence from previous invoice e.g. POS-0004 -> POS-0005', async () => {
      prismaMock.restaurant.findUnique.mockResolvedValue({
        id: 'rest_1',
        invoicePrefix: 'POS',
      });

      prismaMock.menuItem.findMany.mockResolvedValue([
        {
          id: 'item_1',
          name: 'Coffee',
          priceUsd: 2.0,
          isAvailable: true,
          restaurantId: 'rest_1',
        },
      ]);

      prismaMock.invoice.findFirst.mockResolvedValue({
        invoiceNumber: 'POS-0004',
      });
      prismaMock.invoice.findUnique.mockResolvedValue(null);

      prismaMock.invoice.create.mockImplementation(({ data }: any) => ({
        id: 'inv_5',
        ...data,
        createdAt: new Date(),
        items: [],
      }));

      const result = await service.createInvoice('rest_1', {
        items: [{ menuItemId: 'item_1', quantity: 1 }],
        paymentMethod: 'cash',
      });

      expect(result.invoiceNumber).toBe('POS-0005');
    });
  });

  describe('getInvoices', () => {
    it('returns list of serialized invoices for restaurant', async () => {
      prismaMock.invoice.findMany.mockResolvedValue([
        {
          id: 'inv_1',
          invoiceNumber: 'POS-0001',
          restaurantId: 'rest_1',
          subtotalUsd: 10.0,
          taxUsd: 1.0,
          totalUsd: 11.0,
          subtotalKhr: 40000,
          taxKhr: 4000,
          totalKhr: 44000,
          paymentMethod: 'khqr',
          status: 'completed',
          tableNumber: null,
          serverName: null,
          createdAt: new Date(),
          items: [],
        },
      ]);

      const result = await service.getInvoices('rest_1');

      expect(result).toHaveLength(1);
      expect(result[0].invoiceNumber).toBe('POS-0001');
      expect(result[0].payableTotal).toBe(44000);
    });
  });

  describe('getInvoiceById', () => {
    it('returns invoice if it exists and matches restaurant', async () => {
      prismaMock.invoice.findUnique.mockResolvedValue({
        id: 'inv_1',
        invoiceNumber: 'POS-0001',
        restaurantId: 'rest_1',
        subtotalUsd: 10.0,
        taxUsd: 1.0,
        totalUsd: 11.0,
        subtotalKhr: 40000,
        taxKhr: 4000,
        totalKhr: 44000,
        paymentMethod: 'card',
        status: 'completed',
        tableNumber: 'Table 2',
        serverName: 'Vannak',
        createdAt: new Date(),
        items: [],
      });

      const result = await service.getInvoiceById('rest_1', 'inv_1');
      expect(result.id).toBe('inv_1');
      expect(result.tableNumber).toBe('Table 2');
    });

    it('throws NotFoundException if invoice belongs to another restaurant or does not exist', async () => {
      prismaMock.invoice.findUnique.mockResolvedValue({
        id: 'inv_1',
        restaurantId: 'other_rest',
      });

      await expect(service.getInvoiceById('rest_1', 'inv_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
