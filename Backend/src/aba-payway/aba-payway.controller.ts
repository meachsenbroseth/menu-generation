import { Controller, Post, Body, Headers, HttpCode, HttpStatus, Logger, Inject, forwardRef } from '@nestjs/common';
import { AbaPaywayService } from './aba-payway.service.js';
import { UpgradeRequestService } from '../upgrade-request/upgrade-request.service.js';

@Controller('payment/aba')
export class AbaPaywayController {
  private readonly logger = new Logger(AbaPaywayController.name);

  constructor(
    private readonly abaPaywayService: AbaPaywayService,
    @Inject(forwardRef(() => UpgradeRequestService))
    private readonly upgradeRequestService: UpgradeRequestService,
  ) {}

  @Post('callback')
  @HttpCode(HttpStatus.OK)
  async handleCallback(
    @Body() body: any,
    @Headers('hash') _headerHash?: string,
  ) {
    const tranId = body?.tran_id || body?.tranId;
    this.logger.log(`Received ABA callback for transaction: ${tranId}`);

    if (!tranId) {
      return { status: 1, message: 'Missing tran_id' };
    }

    // Check if this transaction is for a subscription upgrade (starts with UPG)
    if (typeof tranId === 'string' && tranId.startsWith('UPG')) {
      try {
        const result = await this.upgradeRequestService.handleAbaPaymentSuccess(tranId, body);
        return { status: 0, message: 'Upgrade processed', data: result };
      } catch (err: any) {
        this.logger.error(`Failed to process upgrade for ${tranId}: ${err.message}`);
        return { status: 1, message: err.message };
      }
    }

    // Other transactions (e.g. Invoices starting with INV or POS) can be handled here
    return { status: 0, message: 'Acknowledged' };
  }
}
