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
  BadRequestException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { UpgradeRequestService } from './upgrade-request.service.js';
import {
  CreateUpgradeRequestDto,
  RejectUpgradeRequestDto,
  InitiatePayUpgradeDto,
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

  @Post('upgrade-requests/pay')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async initiatePaidUpgrade(
    @Req() req: any,
    @Body() dto: InitiatePayUpgradeDto,
  ) {
    const targetPlanId = dto.requestedPlanId || dto.planId;
    if (!targetPlanId) {
      throw new BadRequestException('planId or requestedPlanId is required.');
    }
    return this.upgradeService.initiatePaidUpgrade(req.user.id, targetPlanId);
  }

  @Post('upgrade-requests/:id/verify-payment')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async verifyUpgradePayment(@Req() req: any, @Param('id') id: string) {
    return this.upgradeService.verifyUpgradePayment(req.user.id, id);
  }

  @Get('upgrade-requests/:id/verify-payment')
  @UseGuards(JwtAuthGuard)
  async verifyUpgradePaymentGet(@Req() req: any, @Param('id') id: string) {
    return this.upgradeService.verifyUpgradePayment(req.user.id, id);
  }

  @Get('upgrade-requests/:id/verify')
  @UseGuards(JwtAuthGuard)
  async verifyUpgradeGet(@Req() req: any, @Param('id') id: string) {
    return this.upgradeService.verifyUpgradePayment(req.user.id, id);
  }

  @Post('upgrade-requests/:id/verify')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async verifyUpgradePost(@Req() req: any, @Param('id') id: string) {
    return this.upgradeService.verifyUpgradePayment(req.user.id, id);
  }

  @Get('upgrade-requests/my-status')
  @UseGuards(JwtAuthGuard)
  async getMyStatus(@Req() req: any) {
    return this.upgradeService.getMyStatus(req.user.id);
  }

  @Get('upgrade-requests/:id')
  @UseGuards(JwtAuthGuard)
  async getUpgradeRequestById(@Req() req: any, @Param('id') id: string) {
    return this.upgradeService.getUpgradeRequestById(req.user, id);
  }

  @Delete('upgrade-requests/:id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async cancelUpgradeRequest(@Req() req: any, @Param('id') id: string) {
    return this.upgradeService.cancelUpgradeRequest(req.user.id, id);
  }

  @Patch('upgrade-requests/:id/cancel')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async cancelUpgradeRequestPatch(@Req() req: any, @Param('id') id: string) {
    return this.upgradeService.cancelUpgradeRequest(req.user.id, id);
  }

  @Post('upgrade-requests/:id/cancel')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async cancelUpgradeRequestPost(@Req() req: any, @Param('id') id: string) {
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
