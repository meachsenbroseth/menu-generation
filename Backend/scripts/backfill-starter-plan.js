import 'dotenv/config';
import { PrismaService } from '../dist/prisma/prisma.service.js';

async function main() {
  const isApply = process.argv.includes('--apply');

  const prismaService = new PrismaService();
  await prismaService.onModuleInit();
  const prisma = prismaService.client;

  console.log('--- Checking for Users without a Plan ---');

  const starterPlan = await prisma.plan.findUnique({
    where: { name: 'Starter' },
  });

  if (!starterPlan) {
    console.error('Error: Starter plan not found in database.');
    process.exit(1);
  }

  console.log(`Starter Plan ID: ${starterPlan.id} (name: ${starterPlan.name}, maxMenuItems: ${starterPlan.maxMenuItems})`);

  // Query users where planId is null
  const unassignedUsers = await prisma.user.findMany({
    where: { planId: null },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      restaurant: { select: { id: true, name: true, slug: true } },
    },
  });

  console.log(`\nFound ${unassignedUsers.length} account(s) without a plan:`);
  if (unassignedUsers.length === 0) {
    console.log('✓ All users currently have a valid plan assigned. No backfill needed.');
    process.exit(0);
  }

  console.log(JSON.stringify(unassignedUsers, null, 2));

  if (!isApply) {
    console.log('\n[DRY RUN] To apply this backfill, re-run with: node scripts/backfill-starter-plan.js --apply');
    process.exit(0);
  }

  const result = await prisma.user.updateMany({
    where: { planId: null },
    data: { planId: starterPlan.id },
  });

  console.log(`\n✓ Successfully assigned Starter Plan to ${result.count} account(s).`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Backfill script error:', err);
  process.exit(1);
});
