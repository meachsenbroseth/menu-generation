import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module.js';

describe('InvoiceModule (e2e)', () => {
  let app: INestApplication;
  let authCookie: string;
  let categoryId: string;
  let itemId1: string;
  let itemId2: string;
  let createdInvoiceId: string;
  let createdInvoiceNumber: string;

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

    // Register a fresh test user and restaurant
    const testEmail = `invoice_chef_${Date.now()}@test.com`;
    const regRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: testEmail,
        password: 'Password123!',
        name: 'Invoice Tester',
        restaurantName: `Invoice Rest ${Date.now()}`,
      });

    expect(regRes.status).toBe(201);
    const cookies = regRes.headers['set-cookie'];
    expect(cookies).toBeDefined();
    authCookie = (Array.isArray(cookies) ? cookies : [cookies]).join('; ');

    // Create a category
    const catRes = await request(app.getHttpServer())
      .post('/menu/categories')
      .set('Cookie', authCookie)
      .send({ name: 'Appetizers', sortOrder: 1 });
    expect(catRes.status).toBe(201);
    categoryId = catRes.body.id;

    // Create item 1 ($6.50 = 26,000 KHR)
    const item1Res = await request(app.getHttpServer())
      .post('/menu/items')
      .set('Cookie', authCookie)
      .send({
        name: 'Spring Rolls',
        priceUsd: 6.5,
        categoryId,
        isAvailable: true,
      });
    expect(item1Res.status).toBe(201);
    itemId1 = item1Res.body.id;

    // Create item 2 ($8.00 = 32,000 KHR)
    const item2Res = await request(app.getHttpServer())
      .post('/menu/items')
      .set('Cookie', authCookie)
      .send({
        name: 'Calamari',
        priceUsd: 8.0,
        categoryId,
        isAvailable: true,
      });
    expect(item2Res.status).toBe(201);
    itemId2 = item2Res.body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests to /invoice/catalog', async () => {
    await request(app.getHttpServer()).get('/invoice/catalog').expect(401);
  });

  it('gets catalog for invoice builder (GET /invoice/catalog)', async () => {
    const res = await request(app.getHttpServer())
      .get('/invoice/catalog')
      .set('Cookie', authCookie)
      .expect(200);

    expect(res.body.categories).toBeDefined();
    expect(res.body.items).toBeDefined();
    expect(res.body.items.length).toBe(2);

    const springRolls = res.body.items.find((i: any) => i.id === itemId1);
    expect(springRolls).toBeDefined();
    expect(springRolls.name).toBe('Spring Rolls');
    expect(springRolls.category).toBe('Appetizers');
    expect(springRolls.priceKhr).toBe(26000);
  });

  it('creates an invoice with server-verified totals and POS-0001 sequence (POST /invoice)', async () => {
    // 2 x Spring Rolls ($6.50 each = $13.00, 52,000 KHR)
    // 1 x Calamari ($8.00 each = $8.00, 32,000 KHR)
    // Subtotal: $21.00 (84,000 KHR)
    // Tax (10%): $2.10 (8,400 KHR)
    // Total USD: $23.10
    // Total KHR: 92,400 KHR
    const res = await request(app.getHttpServer())
      .post('/invoice')
      .set('Cookie', authCookie)
      .send({
        items: [
          { menuItemId: itemId1, quantity: 2 },
          { menuItemId: itemId2, quantity: 1 },
        ],
        paymentMethod: 'KHQR',
        tableNumber: 'Table 7',
        serverName: 'Dara Sok',
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    createdInvoiceId = res.body.id;
    createdInvoiceNumber = res.body.invoiceNumber;

    expect(res.body.invoiceNumber).toMatch(/^POS-\d{4}$/);
    createdInvoiceNumber = res.body.invoiceNumber;
    expect(res.body.invoiceNo).toBe(createdInvoiceNumber);
    expect(res.body.paymentMethod).toBe('khqr');
    expect(res.body.tableNumber).toBe('Table 7');
    expect(res.body.serverName).toBe('Dara Sok');
    expect(res.body.restaurantNameSnapshot).toMatch(/^Invoice Rest /);

    expect(res.body.subtotalUsd).toBe(21.0);
    expect(res.body.taxUsd).toBe(2.1);
    expect(res.body.totalUsd).toBe(23.1);

    expect(res.body.subtotalKhr).toBe(84000);
    expect(res.body.taxKhr).toBe(8400);
    expect(res.body.totalKhr).toBe(92400);
    expect(res.body.payableTotal).toBe(92400);
    expect(res.body.roundingAdjustment).toBe(0);

    expect(res.body.items).toHaveLength(2);
    expect(res.body.items[0].nameSnapshot).toBe('Spring Rolls');
    expect(res.body.items[0].quantity).toBe(2);
    expect(res.body.items[0].priceKhr).toBe(26000);
    expect(res.body.items[0].lineTotalKhr).toBe(52000);
  });

  it('increments sequence for subsequent invoice (POS-0002)', async () => {
    const res = await request(app.getHttpServer())
      .post('/invoice')
      .set('Cookie', authCookie)
      .send({
        items: [{ menuItemId: itemId1, quantity: 1 }],
        paymentMethod: 'cash',
        tableNumber: 'Table 2',
        serverName: 'Vicheka',
      })
      .expect(201);

    const firstSeq = parseInt(createdInvoiceNumber.split('-')[1], 10);
    const secondSeq = parseInt(res.body.invoiceNumber.split('-')[1], 10);
    expect(secondSeq).toBe(firstSeq + 1);
    expect(res.body.invoiceNo).toBe(res.body.invoiceNumber);
    expect(res.body.subtotalKhr).toBe(26000);
    expect(res.body.taxKhr).toBe(2600);
    // 26000 + 2600 = 28600, rounded to nearest 100 = 28600
    expect(res.body.totalKhr).toBe(28600);
  });

  it('rejects invoice with nonexistent menu item', async () => {
    await request(app.getHttpServer())
      .post('/invoice')
      .set('Cookie', authCookie)
      .send({
        items: [{ menuItemId: 'nonexistent_id', quantity: 1 }],
        paymentMethod: 'card',
      })
      .expect(400);
  });

  it('rejects invalid payment method', async () => {
    await request(app.getHttpServer())
      .post('/invoice')
      .set('Cookie', authCookie)
      .send({
        items: [{ menuItemId: itemId1, quantity: 1 }],
        paymentMethod: 'bitcoin',
      })
      .expect(400);
  });

  it('lists past invoices (GET /invoice)', async () => {
    const res = await request(app.getHttpServer())
      .get('/invoice')
      .set('Cookie', authCookie)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body[1].invoiceNumber).toBe(createdInvoiceNumber);
  });

  it('fetches single invoice by id (GET /invoice/:id)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/invoice/${createdInvoiceId}`)
      .set('Cookie', authCookie)
      .expect(200);

    expect(res.body.id).toBe(createdInvoiceId);
    expect(res.body.invoiceNumber).toBe(createdInvoiceNumber);
    expect(res.body.items).toHaveLength(2);
  });

  it('returns 404 for nonexistent invoice', async () => {
    await request(app.getHttpServer())
      .get('/invoice/nonexistent_invoice_id')
      .set('Cookie', authCookie)
      .expect(404);
  });
});
