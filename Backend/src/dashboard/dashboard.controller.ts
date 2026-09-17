import { Controller, Get, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  private getRestaurantId(req: Request): string {
    const user = (req.user as any);
    if (user?.role === 'ADMIN') {
      throw new ForbiddenException('Admin users cannot access restaurant features.');
    }
    const restaurantId = user?.restaurantId;
    if (!restaurantId) {
      throw new ForbiddenException('No restaurant associated with this user.');
    }
    return restaurantId;
  }

  @Get('summary')
  async getSummary(@Req() req: Request) {
    const restaurantId = this.getRestaurantId(req);
    return this.dashboardService.getSummary(restaurantId);
  }
}
