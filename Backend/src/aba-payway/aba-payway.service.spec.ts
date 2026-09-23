import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AbaPaywayService } from './aba-payway.service.js';
import { ConfigService } from '@nestjs/config';

describe('AbaPaywayService', () => {
  let service: AbaPaywayService;
  let configServiceMock: Partial<ConfigService>;

  beforeEach(() => {
    configServiceMock = {
      get: vi.fn((key: string, defaultValue?: any) => {
        if (key === 'ABA_MERCHANT_ID') return 'mock_merchant_id';
        if (key === 'ABA_PUBLIC_KEY') return 'test_public_api_key_12345';
        if (key === 'ABA_API_URL')
          return 'https://checkout-sandbox.payway.com.kh/api/payment-gateway/v1/payments';
        return defaultValue;
      }),
    };

    service = new AbaPaywayService(configServiceMock as ConfigService);
  });

  describe('buildQrHashString and createHash', () => {
    it('should correctly format hash string and compute sha512 HMAC in base64', () => {
      const hashStr = service.buildQrHashString({
        reqTime: '20260922101500',
        merchantId: 'mock_merchant_id',
        tranId: 'UPG123456',
        amount: '19.00',
        items: 'W3sibmFtZSI6IlBsYW4gVXBncmFkZSJ9XQ==',
        currency: 'USD',
        purchaseType: 'purchase',
        paymentOption: 'abapay_khqr',
        lifetime: 15,
        qrImageTemplate: 'template3_color',
      });

      expect(hashStr).toContain('20260922101500mock_merchant_idUPG12345619.00');
      const hash = service.createHash(hashStr);
      expect(typeof hash).toBe('string');
      expect(hash.length).toBeGreaterThan(20);
    });

    it('should generate req_time in 14-digit UTC format', () => {
      const reqTime = service.getReqTime();
      expect(reqTime).toMatch(/^\d{14}$/);
    });
  });

  describe('generateQr', () => {
    it('should call ABA generate-qr endpoint and return QR data', async () => {
      const mockResponse = {
        qrString: '00020101021230510016abaakhppxxx...',
        qrImage: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...',
        abapay_deeplink: 'abamobilebank://ababank.com?type=payway&qrcode=0002010...',
        amount: 19,
        currency: 'USD',
        status: {
          code: '0',
          message: 'Success.',
        },
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      } as any);

      const result = await service.generateQr({
        tranId: 'UPG987654',
        amount: 19,
        items: [{ name: 'Grow Plan', quantity: 1, price: 19 }],
      });

      expect(result.qrString).toBe(mockResponse.qrString);
      expect(result.qrImage).toBe(mockResponse.qrImage);
      expect(result.abapayDeeplink).toBe(mockResponse.abapay_deeplink);
      expect(result.amount).toBe(19);
      expect(result.tranId).toBe('UPG987654');
    });

    it('should throw BadRequestException if PayWay returns non-zero status', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          status: {
            code: '1',
            message: 'Wrong Hash.',
          },
        }),
      } as any);

      await expect(
        service.generateQr({
          tranId: 'UPG987654',
          amount: 19,
        }),
      ).rejects.toThrow('Failed to generate ABA QR: Wrong Hash.');
    });
  });

  describe('checkTransaction', () => {
    it('should return isPaid=true when transaction is approved', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 0,
          data: {
            payment_status: 'APPROVED',
            payment_status_code: 0,
            total_amount: '19.00',
            currency: 'USD',
            payment_date: '2026-09-22 10:15:00',
          },
        }),
      } as any);

      const result = await service.checkTransaction('UPG123456');
      expect(result.isPaid).toBe(true);
      expect(result.paymentStatus).toBe('APPROVED');
      expect(result.amount).toBe(19);
    });

    it('should return isPaid=false when transaction is pending', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 0,
          data: {
            payment_status: 'PENDING',
            total_amount: '19.00',
          },
        }),
      } as any);

      const result = await service.checkTransaction('UPG123456');
      expect(result.isPaid).toBe(false);
      expect(result.paymentStatus).toBe('PENDING');
    });
  });
});
