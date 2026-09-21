import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { UpgradeRequestService } from './upgrade-request.service.js';
import {
  CreateUpgradeRequestDto,
  RejectUpgradeRequestDto,
} from './dto/create-upgrade-request.dto.js';

@Controller()
export class UpgradeRequestController {
  constructor(private readonly upgradeService: UpgradeRequestService) {}

  // ─── Tenant Routes ─────────────────────────────────────────────────────────

  @Get('billing/plans')
  @UseGuards(JwtAuthGuard)
  async getBillingInfo(@Req() req: any) {
    return this.upgradeService.getBillingInfo(req.user.id);
  }

  @Post('upgrade-requests')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createUpgradeRequest(
    @Req() req: any,
    @Body() dto: CreateUpgradeRequestDto,
  ) {
    return this.upgradeService.createUpgradeRequest(req.user.id, dto);
  }

  @Get('upgrade-requests/my-status')
  @UseGuards(JwtAuthGuard)
  async getMyStatus(@Req() req: any) {
    return this.upgradeService.getMyStatus(req.user.id);
  }

  @Delete('upgrade-requests/:id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async cancelUpgradeRequest(@Req() req: any, @Param('id') id: string) {
    return this.upgradeService.cancelUpgradeRequest(req.user.id, id);
  }

  // ─── Super-Admin Routes ───────────────────────────────────────────────────

  @Get('admin/upgrade-requests')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAdminUpgradeRequests(@Query('status') status?: string) {
    return this.upgradeService.getAdminUpgradeRequests(status);
  }

  @Patch('admin/upgrade-requests/:id/approve')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.OK)
  async approveUpgradeRequest(@Param('id') id: string) {
    return this.upgradeService.approveUpgradeRequest(id);
  }

  @Patch('admin/upgrade-requests/:id/reject')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.OK)
  async rejectUpgradeRequest(
    @Param('id') id: string,
    @Body() dto: RejectUpgradeRequestDto,
  ) {
    return this.upgradeService.rejectUpgradeRequest(id, dto);
  }
}
