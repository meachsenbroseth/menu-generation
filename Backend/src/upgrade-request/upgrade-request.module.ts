import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AdminModule } from '../admin/admin.module.js';
import { UpgradeRequestService } from './upgrade-request.service.js';
import { UpgradeRequestController } from './upgrade-request.controller.js';

@Module({
  imports: [PrismaModule, AuthModule, AdminModule],
  controllers: [UpgradeRequestController],
  providers: [UpgradeRequestService],
  exports: [UpgradeRequestService],
})
export class UpgradeRequestModule {}
