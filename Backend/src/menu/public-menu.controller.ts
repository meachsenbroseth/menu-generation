import { Controller, Get, Param } from '@nestjs/common';
import { MenuService } from './menu.service.js';

@Controller('menu/public')
export class PublicMenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get(':slug')
  async getPublicMenu(@Param('slug') slug: string) {
    return this.menuService.getPublicMenu(slug);
  }
}
