import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

async function main() {
  const targetEmail = process.argv[2] || 'seth@gmail.com';

  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  });
  const prisma = new PrismaClient({ adapter });
  await prisma.$connect();

  console.log('Seeding default Plans (Starter, Grow)...');

  // 1. Ensure Starter plan exists
  const starterPlan = await prisma.plan.upsert({
    where: { name: 'Starter' },
    update: { price: 0, maxMenuItems: 20, maxBannerSlides: 3, billingInterval: 'month', isActive: true, hasInvoicing: false },
    create: {
      name: 'Starter',
      price: 0,
      billingInterval: 'month',
      description: 'Free forever plan for cafes and single-table testing.',
      maxMenuItems: 20,
      maxBannerSlides: 3,
      isActive: true,
      hasInvoicing: false,
    },
  });
  console.log(`✓ Starter Plan ready (id: ${starterPlan.id}, price: $${starterPlan.price}, hasInvoicing: ${starterPlan.hasInvoicing})`);

  // 2. Ensure Grow plan exists
  const growPlan = await prisma.plan.upsert({
    where: { name: 'Grow' },
    update: { price: 19, maxMenuItems: 500, maxBannerSlides: 10, billingInterval: 'month', isActive: true, hasInvoicing: true },
    create: {
      name: 'Grow',
      price: 19,
      billingInterval: 'month',
      description: 'Professional growth plan for busy restaurants with batch QR codes.',
      maxMenuItems: 500,
      maxBannerSlides: 10,
      isActive: true,
      hasInvoicing: true,
    },
  });
  console.log(`✓ Grow Plan ready (id: ${growPlan.id}, price: $${growPlan.price})`);

  // 3. Assign existing users without a plan to Starter
  const updateResult = await prisma.user.updateMany({
    where: { planId: null },
    data: { planId: starterPlan.id },
  });
  console.log(`✓ Assigned ${updateResult.count} user(s) to Starter Plan`);

  // 4. Promote target user to ADMIN
  const user = await prisma.user.findUnique({
    where: { email: targetEmail },
  });

  if (!user) {
    console.warn(`! Target user with email "${targetEmail}" was not found in the database.`);
    const firstUser = await prisma.user.findFirst();
    if (firstUser) {
      console.log(`Promoting first available user "${firstUser.email}" to ADMIN...`);
      await prisma.user.update({
        where: { id: firstUser.id },
        data: { role: 'ADMIN' },
      });
      console.log(`✓ User ${firstUser.email} is now an ADMIN.`);
    }
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { role: 'ADMIN' },
    });
    console.log(`✓ Successfully promoted ${user.email} (${user.name}) to ADMIN.`);
  }

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('Error in promote-admin script:', err);
  process.exit(1);
});
