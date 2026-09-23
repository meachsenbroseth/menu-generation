import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AbaPaywayService } from './aba-payway.service.js';
import { AbaPaywayController } from './aba-payway.controller.js';
import { UpgradeRequestModule } from '../upgrade-request/upgrade-request.module.js';

@Module({
  imports: [
    ConfigModule,
    forwardRef(() => UpgradeRequestModule),
  ],
  controllers: [AbaPaywayController],
  providers: [AbaPaywayService],
  exports: [AbaPaywayService],
})
export class AbaPaywayModule {}
