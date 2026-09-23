import { Injectable, Logger, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';

export interface GenerateQrItem {
  name: string;
  quantity: number;
  price: number;
}

export interface GenerateQrOptions {
  tranId: string;
  amount: number;
  items?: GenerateQrItem[];
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  currency?: 'USD' | 'KHR';
  purchaseType?: string;
  paymentOption?: string;
  callbackUrl?: string;
  returnDeeplink?: string;
  customFields?: Record<string, any>;
  returnParams?: string;
  lifetimeMinutes?: number;
  qrImageTemplate?: string;
}

export interface GenerateQrResult {
  qrString: string;
  qrImage: string;
  abapayDeeplink: string;
  tranId: string;
  amount: number;
  currency: string;
}

export interface CheckTransactionResult {
  isPaid: boolean;
  paymentStatus: string;
  rawStatus: any;
  tranId: string;
  amount?: number;
  currency?: string;
  paymentDate?: string;
}

export interface CloseTransactionResult {
  success: boolean;
  rawStatus?: any;
}

@Injectable()
export class AbaPaywayService {
  private readonly logger = new Logger(AbaPaywayService.name);

  constructor(private readonly config: ConfigService) {}

  private get merchantId(): string {
    const val = this.config.get<string>('ABA_MERCHANT_ID');
    if (!val) throw new InternalServerErrorException('ABA_MERCHANT_ID is not configured');
    return val;
  }

  private get apiKey(): string {
    const val = this.config.get<string>('ABA_PUBLIC_KEY');
    if (!val) throw new InternalServerErrorException('ABA_PUBLIC_KEY is not configured');
    return val;
  }

  private get apiUrl(): string {
    const url = this.config.get<string>(
      'ABA_API_URL',
      'https://checkout-sandbox.payway.com.kh/api/payment-gateway/v1/payments',
    );
    return url.replace(/\/+$/, '');
  }

  /**
   * Format current date/time in UTC format as YYYYMMDDHHmmss
   */
  public getReqTime(): string {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = String(now.getUTCMonth() + 1).padStart(2, '0');
    const d = String(now.getUTCDate()).padStart(2, '0');
    const h = String(now.getUTCHours()).padStart(2, '0');
    const min = String(now.getUTCMinutes()).padStart(2, '0');
    const s = String(now.getUTCSeconds()).padStart(2, '0');
    return `${y}${m}${d}${h}${min}${s}`;
  }

  /**
   * Build HMAC SHA-512 base64 hash from concatenated parameters
   */
  public createHash(concatenatedData: string): string {
    return crypto
      .createHmac('sha512', this.apiKey)
      .update(concatenatedData)
      .digest('base64');
  }

  /**
   * Build the exact hash string for ABA PayWay QR generation API
   */
  public buildQrHashString(params: {
    reqTime: string;
    merchantId: string;
    tranId: string;
    amount: string;
    items?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    purchaseType?: string | null;
    paymentOption?: string | null;
    callbackUrl?: string | null;
    returnDeeplink?: string | null;
    currency?: string | null;
    customFields?: string | null;
    returnParams?: string | null;
    payout?: string | null;
    lifetime?: number | string | null;
    qrImageTemplate?: string | null;
  }): string {
    return [
      params.reqTime,
      params.merchantId,
      params.tranId,
      params.amount,
      params.items ?? '',
      params.firstName ?? '',
      params.lastName ?? '',
      params.email ?? '',
      params.phone ?? '',
      params.purchaseType ?? '',
      params.paymentOption ?? '',
      params.callbackUrl ?? '',
      params.returnDeeplink ?? '',
      params.currency ?? '',
      params.customFields ?? '',
      params.returnParams ?? '',
      params.payout ?? '',
      params.lifetime != null ? String(params.lifetime) : '',
      params.qrImageTemplate ?? '',
    ].join('');
  }

  /**
   * Generate an ABA PayWay QR code (reusable for both plan upgrade and invoices)
   */
  async generateQr(options: GenerateQrOptions): Promise<GenerateQrResult> {
    const reqTime = this.getReqTime();
    const merchantId = this.merchantId;
    const tranId = options.tranId.slice(0, 20); // ABA tran_id max 20 chars
    const amountNum = Number(options.amount);
    const amountStr = amountNum.toString();
    const currency = options.currency || 'USD';
    const purchaseType = options.purchaseType || 'purchase';
    const paymentOption = options.paymentOption || 'abapay_khqr';
    const lifetime = options.lifetimeMinutes || 15;
    const qrImageTemplate = options.qrImageTemplate || 'template3_color';

    // Base64 encode items if provided
    let itemsBase64: string | null = null;
    if (options.items && options.items.length > 0) {
      itemsBase64 = Buffer.from(JSON.stringify(options.items)).toString('base64');
    }

    // Base64 encode callbackUrl if provided
    let callbackUrlBase64: string | null = null;
    if (options.callbackUrl) {
      callbackUrlBase64 = Buffer.from(options.callbackUrl).toString('base64');
    }

    // Base64 encode customFields if provided
    let customFieldsBase64: string | null = null;
    if (options.customFields) {
      customFieldsBase64 = Buffer.from(JSON.stringify(options.customFields)).toString('base64');
    }

    // Base64 encode returnDeeplink if provided
    let returnDeeplinkBase64: string | null = null;
    if (options.returnDeeplink) {
      returnDeeplinkBase64 = Buffer.from(options.returnDeeplink).toString('base64');
    }

    const b4hash = this.buildQrHashString({
      reqTime,
      merchantId,
      tranId,
      amount: amountStr,
      items: itemsBase64,
      firstName: options.firstName ?? '',
      lastName: options.lastName ?? '',
      email: options.email ?? '',
      phone: options.phone ?? '',
      purchaseType,
      paymentOption,
      callbackUrl: callbackUrlBase64,
      returnDeeplink: returnDeeplinkBase64,
      currency,
      customFields: customFieldsBase64,
      returnParams: options.returnParams ?? null,
      payout: null,
      lifetime,
      qrImageTemplate,
    });

    const hash = this.createHash(b4hash);

    const payload = {
      req_time: reqTime,
      merchant_id: merchantId,
      tran_id: tranId,
      first_name: options.firstName ?? '',
      last_name: options.lastName ?? '',
      email: options.email ?? '',
      phone: options.phone ?? '',
      amount: amountNum,
      purchase_type: purchaseType,
      payment_option: paymentOption,
      items: itemsBase64,
      currency,
      callback_url: callbackUrlBase64,
      return_deeplink: returnDeeplinkBase64,
      custom_fields: customFieldsBase64,
      return_params: options.returnParams ?? null,
      payout: null,
      lifetime,
      qr_image_template: qrImageTemplate,
      hash,
    };

    const endpoint = `${this.apiUrl}/generate-qr`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: any = await response.json();

      if (!response.ok || (data.status && data.status.code !== '0' && data.status.code !== 0)) {
        const errorMsg = data?.status?.message || `ABA PayWay returned status ${data?.status?.code}`;
        this.logger.error(`ABA generate-qr failed: ${errorMsg}`);
        throw new BadRequestException(`Failed to generate ABA QR: ${errorMsg}`);
      }

      return {
        qrString: data.qrString,
        qrImage: data.qrImage,
        abapayDeeplink: data.abapay_deeplink,
        tranId,
        amount: amountNum,
        currency,
      };
    } catch (err: any) {
      if (err instanceof BadRequestException) {
        throw err;
      }
      this.logger.error(`Network or unexpected error calling ABA PayWay generate-qr: ${err.message}`);
      throw new InternalServerErrorException(
        'Unable to connect to ABA PayWay payment gateway. Please try again or request manual approval.',
      );
    }
  }

  /**
   * Check transaction status with ABA PayWay check-transaction-2 API
   */
  async checkTransaction(tranId: string): Promise<CheckTransactionResult> {
    const reqTime = this.getReqTime();
    const merchantId = this.merchantId;
    const b4hash = `${reqTime}${merchantId}${tranId}`;
    const hash = this.createHash(b4hash);

    const payload = {
      req_time: reqTime,
      merchant_id: merchantId,
      tran_id: tranId,
      hash,
    };

    const endpoint = `${this.apiUrl}/check-transaction-2`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const resJson: any = await response.json();

      // Check for success responses
      // Typically: { status: 0, data: { payment_status: 'APPROVED', ... } }
      const statusCode = resJson?.status?.code ?? resJson?.status;
      const paymentStatus =
        resJson?.data?.payment_status ||
        (statusCode === 0 || statusCode === '0' ? 'PENDING' : 'FAILED');

      const isApproved =
        paymentStatus === 'APPROVED' ||
        resJson?.data?.payment_status_code === 0 ||
        resJson?.data?.payment_status_code === '0';

      return {
        isPaid: isApproved,
        paymentStatus: isApproved ? 'APPROVED' : paymentStatus,
        rawStatus: resJson,
        tranId,
        amount: resJson?.data?.total_amount ? Number(resJson.data.total_amount) : undefined,
        currency: resJson?.data?.currency,
        paymentDate: resJson?.data?.payment_date,
      };
    } catch (err: any) {
      this.logger.error(`Error checking ABA PayWay transaction ${tranId}: ${err.message}`);
      return {
        isPaid: false,
        paymentStatus: 'UNCHECKED_ERROR',
        rawStatus: null,
        tranId,
      };
    }
  }

  /**
   * Close/cancel a pending transaction with ABA PayWay close-transaction API
   */
  async closeTransaction(tranId: string): Promise<CloseTransactionResult> {
    const reqTime = this.getReqTime();
    const merchantId = this.merchantId;
    const b4hash = `${reqTime}${merchantId}${tranId}`;
    const hash = this.createHash(b4hash);

    const payload = {
      req_time: reqTime,
      merchant_id: merchantId,
      tran_id: tranId,
      hash,
    };

    const endpoint = `${this.apiUrl}/close-transaction`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const resJson: any = await response.json();
      const statusCode = resJson?.status?.code ?? resJson?.status;
      const isSuccess = statusCode === 0 || statusCode === '0';

      if (!isSuccess) {
        this.logger.warn(
          `ABA PayWay close-transaction returned status ${statusCode} for ${tranId}: ${resJson?.status?.message || JSON.stringify(resJson)}`,
        );
      }

      return {
        success: isSuccess,
        rawStatus: resJson,
      };
    } catch (err: any) {
      this.logger.error(`Error closing ABA PayWay transaction ${tranId}: ${err.message}`);
      return {
        success: false,
        rawStatus: null,
      };
    }
  }
}
