import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module.js';

describe('Account Slug Validation & Availability (e2e)', () => {
  let app: INestApplication;
  let userACookie: string;
  let userBCookie: string;
  let userASlug: string;
  let userBSlug: string;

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

    // Register User A
    const resA = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `chef_a_${timestamp}@mekong.test`,
        password: 'Password123!',
        name: 'Chef A',
        restaurantName: `Restaurant A ${timestamp}`,
      });
    expect(resA.status).toBe(201);
    const cookiesA = resA.headers['set-cookie'];
    userACookie = (Array.isArray(cookiesA) ? cookiesA : [cookiesA]).join('; ');

    const meResA = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', userACookie);
    userASlug = meResA.body.user.restaurantSlug;

    // Register User B
    const resB = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `chef_b_${timestamp}@mekong.test`,
        password: 'Password123!',
        name: 'Chef B',
        restaurantName: `Restaurant B ${timestamp}`,
      });
    expect(resB.status).toBe(201);
    const cookiesB = resB.headers['set-cookie'];
    userBCookie = (Array.isArray(cookiesB) ? cookiesB : [cookiesB]).join('; ');

    const meResB = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', userBCookie);
    userBSlug = meResB.body.user.restaurantSlug;
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests to slug-availability endpoint (401)', async () => {
    await request(app.getHttpServer())
      .get('/account/settings/slug-availability?slug=test-slug')
      .expect(401);
  });

  it('returns available: false for empty or missing slug', async () => {
    const res = await request(app.getHttpServer())
      .get('/account/settings/slug-availability?slug=')
      .set('Cookie', userACookie)
      .expect(200);

    expect(res.body).toEqual({
      available: false,
      reason: 'Slug cannot be empty.',
    });
  });

  it('returns available: false for format-invalid slug', async () => {
    const res = await request(app.getHttpServer())
      .get('/account/settings/slug-availability?slug=Invalid%20Slug%21')
      .set('Cookie', userACookie)
      .expect(200);

    expect(res.body).toEqual({
      available: false,
      reason: 'Slug can only contain lowercase letters, numbers, and hyphens.',
    });
  });

  it('reports available: true when checking own current restaurant slug', async () => {
    const res = await request(app.getHttpServer())
      .get(`/account/settings/slug-availability?slug=${userASlug}`)
      .set('Cookie', userACookie)
      .expect(200);

    expect(res.body).toEqual({
      available: true,
    });
  });

  it('reports available: false when checking a slug taken by another restaurant', async () => {
    const res = await request(app.getHttpServer())
      .get(`/account/settings/slug-availability?slug=${userBSlug}`)
      .set('Cookie', userACookie)
      .expect(200);

    expect(res.body).toEqual({
      available: false,
      reason: 'This menu URL is already taken. Please choose another.',
    });
  });

  it('reports available: true when checking an unused valid slug', async () => {
    const uniqueSlug = `free-slug-${Date.now()}`;
    const res = await request(app.getHttpServer())
      .get(`/account/settings/slug-availability?slug=${uniqueSlug}`)
      .set('Cookie', userACookie)
      .expect(200);

    expect(res.body).toEqual({
      available: true,
    });
  });

  it('allows saving settings when keeping own current slug', async () => {
    const res = await request(app.getHttpServer())
      .patch('/account/settings')
      .set('Cookie', userACookie)
      .send({
        restaurantSlug: userASlug,
        phone: '123456789',
      })
      .expect(200);

    expect(res.body.restaurant.slug).toBe(userASlug);
  });

  it('rejects saving settings with 409 Conflict when slug is taken by another restaurant', async () => {
    const res = await request(app.getHttpServer())
      .patch('/account/settings')
      .set('Cookie', userACookie)
      .send({
        restaurantSlug: userBSlug,
      })
      .expect(409);

    expect(res.body.message).toBe('This menu URL is already taken. Please choose another.');
  });

  it('successfully updates slug when new slug is unique', async () => {
    const newUniqueSlug = `brand-new-${Date.now()}`;
    const res = await request(app.getHttpServer())
      .patch('/account/settings')
      .set('Cookie', userACookie)
      .send({
        restaurantSlug: newUniqueSlug,
      })
      .expect(200);

    expect(res.body.restaurant.slug).toBe(newUniqueSlug);

    // Verify it is now user A's slug
    const checkRes = await request(app.getHttpServer())
      .get(`/account/settings/slug-availability?slug=${newUniqueSlug}`)
      .set('Cookie', userACookie)
      .expect(200);

    expect(checkRes.body).toEqual({ available: true });
  });
});
