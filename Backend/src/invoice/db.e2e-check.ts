import { describe, it } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';

describe('DB check', () => {
  it('reads db', async () => {
    const prisma = new PrismaService();
    await prisma.onModuleInit();
    const users = await prisma.user.findMany({ include: { restaurant: true } });
    console.log('USERS_IN_DB:', JSON.stringify(users.map(u => ({ id: u.id, email: u.email, restaurantId: u.restaurantId, restaurant: u.restaurant?.name }))));
    const categories = await prisma.category.findMany({ include: { items: true } });
    console.log('CATEGORIES_IN_DB:', JSON.stringify(categories.map(c => ({ id: c.id, name: c.name, itemsCount: c.items.length, items: c.items.map(i => ({ id: i.id, name: i.name, isAvailable: i.isAvailable, priceUsd: i.priceUsd })) }))));
    await prisma.client.$disconnect();
  });
});
