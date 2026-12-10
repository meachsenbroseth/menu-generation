import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('MenuModule & BannerModule (e2e)', () => {
  let app: INestApplication;
  let authCookie: string;
  let categoryId: string;
  let secondCategoryId: string;
  let itemId: string;
  let unavailableItemId: string;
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

    const second = await request(app.getHttpServer())
      .post('/menu/categories')
      .set('Cookie', authCookie)
      .send({ name: 'Drinks', sortOrder: 0 })
      .expect(201);
    secondCategoryId = second.body.id;

    await request(app.getHttpServer())
      .post('/menu/categories')
      .set('Cookie', authCookie)
      .send({ name: ' appetizers ' })
      .expect(409);
    await request(app.getHttpServer())
      .post('/menu/categories')
      .set('Cookie', authCookie)
      .send({ name: '   ' })
      .expect(400);
  });

  it('lists categories with nested items (GET /menu/categories)', async () => {
    const res = await request(app.getHttpServer())
      .get('/menu/categories')
      .set('Cookie', authCookie)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(2);
    const cat = res.body.find((c: any) => c.id === categoryId);
    expect(cat).toBeDefined();
    expect(cat.items).toEqual([]);
  });

  it('reorders categories and persists the requested order', async () => {
    await request(app.getHttpServer())
      .patch('/menu/categories/reorder')
      .set('Cookie', authCookie)
      .send({ ids: [categoryId, secondCategoryId] })
      .expect(200);

    const listed = await request(app.getHttpServer())
      .get('/menu/categories')
      .set('Cookie', authCookie)
      .expect(200);
    expect(listed.body.map((category: any) => category.id)).toEqual([
      categoryId,
      secondCategoryId,
    ]);
    expect(listed.body.map((category: any) => category.sortOrder)).toEqual([0, 1]);

    await request(app.getHttpServer())
      .patch('/menu/categories/reorder')
      .set('Cookie', authCookie)
      .send({ ids: [categoryId] })
      .expect(400);
    await request(app.getHttpServer())
      .patch('/menu/categories/reorder')
      .set('Cookie', authCookie)
      .send({ ids: [categoryId, 'category-owned-by-another-restaurant'] })
      .expect(404);
  });

  it('updates a category (PATCH /menu/categories/:id)', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/menu/categories/${categoryId}`)
      .set('Cookie', authCookie)
      .send({ name: 'Fresh Appetizers', nameKm: 'អាហារចាប់ផ្តើម' })
      .expect(200);

    expect(res.body.name).toBe('Fresh Appetizers');
    expect(res.body.nameKm).toBe('អាហារចាប់ផ្តើម');
    expect(Array.isArray(res.body.items)).toBe(true);

    await request(app.getHttpServer())
      .patch(`/menu/categories/${categoryId}`)
      .set('Cookie', authCookie)
      .send({ name: 'fresh appetizers' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/menu/categories/${categoryId}`)
      .set('Cookie', authCookie)
      .send({ name: 'DRINKS' })
      .expect(409);
    await request(app.getHttpServer())
      .patch(`/menu/categories/${categoryId}`)
      .set('Cookie', authCookie)
      .send({ name: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/menu/categories/${categoryId}`)
      .set('Cookie', authCookie)
      .send({ name: 'Fresh Appetizers' })
      .expect(200);

    const publicMenu = await request(app.getHttpServer())
      .get(`/menu/public/${restaurantSlug}`)
      .expect(200);
    const publicCategory = publicMenu.body.categories.find((category: any) => category.id === categoryId);
    expect(publicCategory.name).toBe('Fresh Appetizers');
    expect(publicCategory.nameKm).toBe('អាហារចាប់ផ្តើម');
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
    const unavailable = await request(app.getHttpServer())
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
    unavailableItemId = unavailable.body.id;
  });

  it('blocks deletion of a category that still contains menu items', async () => {
    const response = await request(app.getHttpServer())
      .delete(`/menu/categories/${categoryId}`)
      .set('Cookie', authCookie)
      .expect(409);
    expect(response.body.message).toContain('2 menu item(s)');

    const items = await request(app.getHttpServer())
      .get('/menu/items')
      .set('Cookie', authCookie)
      .expect(200);
    expect(items.body.some((item: any) => item.id === itemId)).toBe(true);
    expect(items.body.some((item: any) => item.id === unavailableItemId)).toBe(true);
  });

  it('updates a menu item (PATCH /menu/items/:id)', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/menu/items/${itemId}`)
      .set('Cookie', authCookie)
      .send({
        name: 'Crispy Spring Rolls (4 pcs)',
        priceUsd: 5.0,
        inStock: false,
      })
      .expect(200);

    expect(res.body.name).toBe('Crispy Spring Rolls (4 pcs)');
    expect(res.body.priceUsd).toBe(5.0);
    expect(res.body.priceKhr).toBe(20000);
    expect(res.body.inStock).toBe(false);
    const prisma = app.get(PrismaService);
    const updated = await prisma.menuItem.findUnique({
      where: { id: itemId },
      select: { inStock: true },
    });
    expect(updated).toEqual({ inStock: false });

    await request(app.getHttpServer())
      .patch(`/menu/items/${itemId}`)
      .set('Cookie', authCookie)
      .send({ inStock: true })
      .expect(200);
  });

  it('persists stock changes and returns inStock from owner and public endpoints', async () => {
    const prisma = app.get(PrismaService);
    const before = await prisma.menuItem.findUnique({
      where: { id: itemId },
      select: { inStock: true },
    });
    expect(before).toEqual({ inStock: true });

    const stockPatchPath = `/menu/items/${itemId}/stock`;
    const stockPatchBody = { inStock: false };
    const patched = await request(app.getHttpServer())
      .patch(stockPatchPath)
      .set('Cookie', authCookie)
      .send(stockPatchBody)
      .expect(200);

    expect(patched.body.id).toBe(itemId);
    expect(patched.body.inStock).toBe(false);
    const after = await prisma.menuItem.findUnique({
      where: { id: itemId },
      select: { inStock: true },
    });
    expect(after).toEqual({ inStock: false });

    // Owner list endpoint returns the persisted value
    const list = await request(app.getHttpServer())
      .get('/menu/categories')
      .set('Cookie', authCookie)
      .expect(200);
    const listedItem = list.body
      .find((c: any) => c.id === categoryId)
      ?.items.find((i: any) => i.id === itemId);
    expect(listedItem).toBeDefined();
    expect(listedItem.inStock).toBe(false);

    // Owner detail endpoint returns the persisted value
    const detail = await request(app.getHttpServer())
      .get(`/menu/items/${itemId}`)
      .set('Cookie', authCookie)
      .expect(200);
    expect(detail.body.inStock).toBe(false);

    // Public menu still exposes the item (out-of-stock items stay visible)
    const publicRes = await request(app.getHttpServer())
      .get(`/menu/public/${restaurantSlug}`)
      .expect(200);
    const publicItem = publicRes.body.categories
      .flatMap((c: any) => c.items)
      .find((i: any) => i.id === itemId);
    expect(publicItem).toBeDefined();
    expect(publicItem.inStock).toBe(false);

    // Non-boolean values are rejected
    await request(app.getHttpServer())
      .patch(`/menu/items/${itemId}/stock`)
      .set('Cookie', authCookie)
      .send({ inStock: 'nope' })
      .expect(400);

    // Restore stock for the following tests
    const restored = await request(app.getHttpServer())
      .patch(`/menu/items/${itemId}/stock`)
      .set('Cookie', authCookie)
      .send({ inStock: true })
      .expect(200);
    expect(restored.body.inStock).toBe(true);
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

    await request(app.getHttpServer())
      .delete(`/menu/items/${unavailableItemId}`)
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

    await request(app.getHttpServer())
      .delete(`/menu/categories/${secondCategoryId}`)
      .set('Cookie', authCookie)
      .expect(200);
  });
});
