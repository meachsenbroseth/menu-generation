import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

// Prisma v7 generated client uses a factory pattern (getPrismaClientClass).
// Extending it breaks TypeScript inference. We use composition instead.

@Injectable()
export class PrismaService implements OnModuleInit {
  readonly client: InstanceType<typeof PrismaClient>;

  constructor() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
    });
    this.client = new PrismaClient({ adapter });
  }

  async onModuleInit() {
    await this.client.$connect();
  }

  // Expose delegates as pass-throughs so call-sites can use this.prisma.user, etc.
  get user() { return this.client.user; }
  get plan() { return this.client.plan; }
  get restaurant() { return this.client.restaurant; }
  get category() { return this.client.category; }
  get menuItem() { return this.client.menuItem; }
  get tag() { return this.client.tag; }
  get menuItemTag() { return this.client.menuItemTag; }
  get bannerSlide() { return this.client.bannerSlide; }
  get refreshToken() { return this.client.refreshToken; }
  get passwordResetToken() { return this.client.passwordResetToken; }
  get invoice() { return this.client.invoice; }
  get invoiceItem() { return this.client.invoiceItem; }
  get upgradeRequest() { return this.client.upgradeRequest; }

  get $transaction(): InstanceType<typeof PrismaClient>['$transaction'] {
    return this.client.$transaction.bind(this.client);
  }
}
