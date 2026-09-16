import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module.js';

describe('DashboardModule (e2e)', () => {
  let app: INestApplication;
  let authCookie: string;
  let categoryId: string;
  let menuItemId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: false }),
    );
    await app.init();

    const timestamp = Date.now();

    // Register test user
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `dashboard_tester_${timestamp}@mekong.test`,
        password: 'Password123!',
        name: 'Dashboard Tester',
        restaurantName: `Dashboard Bistro ${timestamp}`,
      });
    expect(res.status).toBe(201);
    const cookies = res.headers['set-cookie'];
    authCookie = (Array.isArray(cookies) ? cookies : [cookies]).join('; ');
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests to GET /dashboard/summary (401)', async () => {
    await request(app.getHttpServer())
      .get('/dashboard/summary')
      .expect(401);
  });

  it('returns empty summary structure for brand-new restaurant', async () => {
    const res = await request(app.getHttpServer())
      .get('/dashboard/summary')
      .set('Cookie', authCookie)
      .expect(200);

    expect(res.body).toMatchObject({
      todayRevenueUsd: 0,
      todayRevenueKhr: 0,
      todayInvoiceCount: 0,
      topItems: [],
      totalMenuItems: 0,
      totalCategories: 0,
      recentInvoices: [],
    });

    expect(res.body.last7DaysRevenue).toHaveLength(7);
    const todayBucket = res.body.last7DaysRevenue[6];
    expect(todayBucket.label).toBe('Today');
    expect(todayBucket.totalUsd).toBe(0);
    expect(todayBucket.totalKhr).toBe(0);
  });

  it('reflects menu items, categories, and today invoices after sales activity', async () => {
    // 1. Create a category
    const catRes = await request(app.getHttpServer())
      .post('/menu/categories')
      .set('Cookie', authCookie)
      .send({ name: 'Signatures' })
      .expect(201);
    categoryId = catRes.body.id;

    // 2. Create a menu item
    const itemRes = await request(app.getHttpServer())
      .post('/menu/items')
      .set('Cookie', authCookie)
      .send({
        name: 'Kampot Pepper Crab',
        priceUsd: 12.5,
        categoryId,
      })
      .expect(201);
    menuItemId = itemRes.body.id;

    // 3. Create an invoice
    const invRes = await request(app.getHttpServer())
      .post('/invoice')
      .set('Cookie', authCookie)
      .send({
        items: [
          {
            menuItemId,
            quantity: 2,
          },
        ],
        paymentMethod: 'khqr',
        tableNumber: 'T-05',
        serverName: 'Dara',
      })
      .expect(201);

    const createdInvoice = invRes.body;
    expect(createdInvoice.totalUsd).toBe(25);

    // 4. Fetch dashboard summary and verify updated stats
    const summaryRes = await request(app.getHttpServer())
      .get('/dashboard/summary')
      .set('Cookie', authCookie)
      .expect(200);

    const summary = summaryRes.body;

    expect(summary.totalCategories).toBe(1);
    expect(summary.totalMenuItems).toBe(1);
    expect(summary.todayInvoiceCount).toBe(1);
    expect(summary.todayRevenueUsd).toBe(25);
    expect(summary.todayRevenueKhr).toBe(100000);

    // Verify 7-day trend
    expect(summary.last7DaysRevenue).toHaveLength(7);
    const todayBucket = summary.last7DaysRevenue[6];
    expect(todayBucket.label).toBe('Today');
    expect(todayBucket.totalUsd).toBe(25);
    expect(todayBucket.totalKhr).toBe(100000);

    // Verify top selling items
    expect(summary.topItems).toHaveLength(1);
    expect(summary.topItems[0]).toMatchObject({
      id: menuItemId,
      name: 'Kampot Pepper Crab',
      quantitySold: 2,
      totalRevenueUsd: 25,
      categoryName: 'Signatures',
    });

    // Verify recent invoices
    expect(summary.recentInvoices).toHaveLength(1);
    expect(summary.recentInvoices[0].invoiceNumber).toBe(createdInvoice.invoiceNumber);
    expect(summary.recentInvoices[0].paymentMethod).toBe('khqr');
    expect(summary.recentInvoices[0].tableNumber).toBe('T-05');
  });
});
