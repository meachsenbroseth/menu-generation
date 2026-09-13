import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module.js';

describe('MenuModule (e2e)', () => {
  let app: INestApplication;
  let authCookie: string;
  let categoryId: string;
  let itemId: string;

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

    // Register a test user
    const testEmail = `e2e_chef_${Date.now()}@mekong.test`;
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: testEmail,
        password: 'Password123!',
        name: 'Chef Tester',
        restaurantName: `Mekong Test ${Date.now()}`,
      });

    expect(res.status).toBe(201);
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    // Keep the access_token cookie
    authCookie = (Array.isArray(cookies) ? cookies : [cookies]).join('; ');
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests to /menu/categories', async () => {
    await request(app.getHttpServer()).get('/menu/categories').expect(401);
  });

  it('creates a new category (POST /menu/categories)', async () => {
    const res = await request(app.getHttpServer())
      .post('/menu/categories')
      .set('Cookie', authCookie)
      .send({ name: 'Appetizers', sortOrder: 1 })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.name).toBe('Appetizers');
    categoryId = res.body.id;
  });

  it('lists categories with nested items (GET /menu/categories)', async () => {
    const res = await request(app.getHttpServer())
      .get('/menu/categories')
      .set('Cookie', authCookie)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    const cat = res.body.find((c: any) => c.id === categoryId);
    expect(cat).toBeDefined();
    expect(cat.items).toEqual([]);
  });

  it('updates a category (PATCH /menu/categories/:id)', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/menu/categories/${categoryId}`)
      .set('Cookie', authCookie)
      .send({ name: 'Fresh Appetizers' })
      .expect(200);

    expect(res.body.name).toBe('Fresh Appetizers');
  });

  it('creates a menu item (POST /menu/items)', async () => {
    const res = await request(app.getHttpServer())
      .post('/menu/items')
      .set('Cookie', authCookie)
      .send({
        name: 'Spring Rolls',
        description: 'Crispy rolls',
        priceUsd: 4.5,
        categoryId: categoryId,
        imageUrl: 'https://example.com/rolls.jpg',
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.name).toBe('Spring Rolls');
    expect(res.body.priceUsd).toBe(4.5);
    expect(res.body.priceKhr).toBe(18000);
    expect(res.body.image).toBe('https://example.com/rolls.jpg');
    expect(res.body.category).toBe(categoryId);
    itemId = res.body.id;
  });

  it('updates a menu item (PATCH /menu/items/:id)', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/menu/items/${itemId}`)
      .set('Cookie', authCookie)
      .send({
        name: 'Crispy Spring Rolls (4 pcs)',
        priceUsd: 5.0,
      })
      .expect(200);

    expect(res.body.name).toBe('Crispy Spring Rolls (4 pcs)');
    expect(res.body.priceUsd).toBe(5.0);
    expect(res.body.priceKhr).toBe(20000);
  });

  it('verifies item appears inside GET /menu/categories', async () => {
    const res = await request(app.getHttpServer())
      .get('/menu/categories')
      .set('Cookie', authCookie)
      .expect(200);

    const cat = res.body.find((c: any) => c.id === categoryId);
    expect(cat).toBeDefined();
    expect(cat.items.length).toBe(1);
    expect(cat.items[0].id).toBe(itemId);
    expect(cat.items[0].name).toBe('Crispy Spring Rolls (4 pcs)');
    expect(cat.items[0].priceKhr).toBe(20000);
  });

  it('deletes a menu item (DELETE /menu/items/:id)', async () => {
    await request(app.getHttpServer())
      .delete(`/menu/items/${itemId}`)
      .set('Cookie', authCookie)
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/menu/categories')
      .set('Cookie', authCookie)
      .expect(200);

    const cat = res.body.find((c: any) => c.id === categoryId);
    expect(cat.items.length).toBe(0);
  });

  it('deletes a category (DELETE /menu/categories/:id)', async () => {
    await request(app.getHttpServer())
      .delete(`/menu/categories/${categoryId}`)
      .set('Cookie', authCookie)
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/menu/categories')
      .set('Cookie', authCookie)
      .expect(200);

    const cat = res.body.find((c: any) => c.id === categoryId);
    expect(cat).toBeUndefined();
  });
});
