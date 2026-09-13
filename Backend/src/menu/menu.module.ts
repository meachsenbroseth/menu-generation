import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { MenuController } from './menu.controller.js';
import { PublicMenuController } from './public-menu.controller.js';
import { MenuService } from './menu.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [MenuController, PublicMenuController],
  providers: [MenuService],
  exports: [MenuService],
})
export class MenuModule {}
