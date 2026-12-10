import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { MailerModule } from './mailer/mailer.module.js';
import { AccountModule } from './account/account.module.js';
import { MenuModule } from './menu/menu.module.js';
import { TagsModule } from './tags/tags.module.js';
import { UploadModule } from './upload/upload.module.js';
import { BannerModule } from './banner/banner.module.js';
import { InvoiceModule } from './invoice/invoice.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { AdminModule } from './admin/admin.module.js';
import { UpgradeRequestModule } from './upgrade-request/upgrade-request.module.js';
import { AbaPaywayModule } from './aba-payway/aba-payway.module.js';
import { SitemapModule } from './sitemap/sitemap.module.js';
import { PlanModule } from './plan/plan.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    MailerModule,
    AuthModule,
    AccountModule,
    MenuModule,
    TagsModule,
    UploadModule,
    BannerModule,
    InvoiceModule,
    DashboardModule,
    AdminModule,
    UpgradeRequestModule,
    AbaPaywayModule,
    SitemapModule,
    PlanModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
