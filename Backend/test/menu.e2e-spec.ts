import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module.js';

describe('MenuModule & BannerModule (e2e)', () => {
  let app: INestApplication;
  let authCookie: string;
  let categoryId: string;
  let itemId: string;
  let restaurantSlug: string;
  let bannerId: string;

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

    // Grab the registered restaurant slug
    const meRes = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', authCookie);
    restaurantSlug = meRes.body.user.restaurantSlug;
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

  it('creates an available and an unavailable menu item (POST /menu/items)', async () => {
    const res = await request(app.getHttpServer())
      .post('/menu/items')
      .set('Cookie', authCookie)
      .send({
        name: 'Spring Rolls',
        description: 'Crispy rolls',
        priceUsd: 4.5,
        categoryId: categoryId,
        imageUrl: 'https://example.com/rolls.jpg',
        isAvailable: true,
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.name).toBe('Spring Rolls');
    expect(res.body.priceUsd).toBe(4.5);
    expect(res.body.priceKhr).toBe(18000);
    expect(res.body.image).toBe('https://example.com/rolls.jpg');
    expect(res.body.category).toBe(categoryId);
    itemId = res.body.id;

    // Create unavailable item
    await request(app.getHttpServer())
      .post('/menu/items')
      .set('Cookie', authCookie)
      .send({
        name: 'Sold Out Drink',
        description: 'Not available today',
        priceUsd: 2.0,
        categoryId: categoryId,
        isAvailable: false,
      })
      .expect(201);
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

  it('updates restaurant menuTemplate to modern via PATCH /account/settings', async () => {
    const res = await request(app.getHttpServer())
      .patch('/account/settings')
      .set('Cookie', authCookie)
      .send({ menuTemplate: 'modern' })
      .expect(200);

    expect(res.body.restaurant.menuTemplate).toBe('modern');
  });

  it('updates restaurant menuTemplate to card-grid via PATCH /account/settings', async () => {
    const res = await request(app.getHttpServer())
      .patch('/account/settings')
      .set('Cookie', authCookie)
      .send({ menuTemplate: 'card-grid' })
      .expect(200);

    expect(res.body.restaurant.menuTemplate).toBe('card-grid');
  });

  it('creates a banner slide via POST /banners', async () => {
    const res = await request(app.getHttpServer())
      .post('/banners')
      .set('Cookie', authCookie)
      .send({
        imageUrl: 'https://example.com/banner.jpg',
        title: 'Grand Opening Special',
        subtitle: '20% off entire menu',
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.title).toBe('Grand Opening Special');
    expect(res.body.subtitle).toBe('20% off entire menu');
    expect(res.body.isActive).toBe(true);
    bannerId = res.body.id;
  });

  it('lists banner slides via GET /banners', async () => {
    const res = await request(app.getHttpServer())
      .get('/banners')
      .set('Cookie', authCookie)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
    expect(res.body[0].id).toBe(bannerId);
  });

  it('fetches public menu without auth (GET /menu/public/:slug) with available items, menuTemplate, and active banners', async () => {
    const res = await request(app.getHttpServer())
      .get(`/menu/public/${restaurantSlug}`)
      .expect(200);

    expect(res.body.restaurant).toBeDefined();
    expect(res.body.restaurant.slug).toBe(restaurantSlug);
    expect(res.body.restaurant.name).toContain('Mekong Test');
    expect(res.body.restaurant.menuTemplate).toBe('card-grid');

    // Verify no leaked private fields
    expect(res.body.restaurant.ownerId).toBeUndefined();
    expect(res.body.restaurant.taxId).toBeUndefined();
    expect(res.body.restaurant.invoicePrefix).toBeUndefined();

    // Verify banners array contains active slide
    expect(Array.isArray(res.body.banners)).toBe(true);
    expect(res.body.banners.length).toBe(1);
    expect(res.body.banners[0].id).toBe(bannerId);
    expect(res.body.banners[0].title).toBe('Grand Opening Special');

    // Verify categories contain ONLY available items
    expect(Array.isArray(res.body.categories)).toBe(true);
    const cat = res.body.categories.find((c: any) => c.id === categoryId);
    expect(cat).toBeDefined();
    expect(cat.items.length).toBe(1);
    expect(cat.items[0].name).toBe('Crispy Spring Rolls (4 pcs)');
    expect(cat.items[0].isAvailable).toBe(true);
  });

  it('updates a banner slide via PATCH /banners/:id', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/banners/${bannerId}`)
      .set('Cookie', authCookie)
      .send({
        subtitle: 'Updated discount 25%',
      })
      .expect(200);

    expect(res.body.subtitle).toBe('Updated discount 25%');
  });

  it('deletes a banner slide via DELETE /banners/:id', async () => {
    await request(app.getHttpServer())
      .delete(`/banners/${bannerId}`)
      .set('Cookie', authCookie)
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/banners')
      .set('Cookie', authCookie)
      .expect(200);

    expect(res.body.length).toBe(0);
  });

  it('returns 404 for non-existent restaurant slug (GET /menu/public/:slug)', async () => {
    await request(app.getHttpServer())
      .get('/menu/public/definitely-non-existent-restaurant-slug-999')
      .expect(404);
  });

  it('deletes a menu item (DELETE /menu/items/:id)', async () => {
    await request(app.getHttpServer())
      .delete(`/menu/items/${itemId}`)
      .set('Cookie', authCookie)
      .expect(200);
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
