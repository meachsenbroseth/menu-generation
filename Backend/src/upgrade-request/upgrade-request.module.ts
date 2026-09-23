import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AdminModule } from '../admin/admin.module.js';
import { AbaPaywayModule } from '../aba-payway/aba-payway.module.js';
import { UpgradeRequestService } from './upgrade-request.service.js';
import { UpgradeRequestController } from './upgrade-request.controller.js';

@Module({
  imports: [PrismaModule, AuthModule, AdminModule, forwardRef(() => AbaPaywayModule)],
  controllers: [UpgradeRequestController],
  providers: [UpgradeRequestService],
  exports: [UpgradeRequestService],
})
export class UpgradeRequestModule {}
