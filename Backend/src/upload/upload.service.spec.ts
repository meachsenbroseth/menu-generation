import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UploadService } from './upload.service.js';
import { UploadController } from './upload.controller.js';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';

vi.mock('cloudinary', () => ({
  v2: {
    config: vi.fn(),
    uploader: {
      upload_stream: vi.fn(),
      destroy: vi.fn(),
    },
  },
}));

describe('UploadService & UploadController', () => {
  let service: UploadService;
  let controller: UploadController;
  let configMock: any;

  beforeEach(() => {
    vi.clearAllMocks();
    configMock = {
      get: vi.fn((key: string) => {
        if (key === 'CLOUDINARY_CLOUD_NAME') return 'test_cloud';
        if (key === 'CLOUDINARY_API_KEY') return 'test_key';
        if (key === 'CLOUDINARY_API_SECRET') return 'test_secret';
        return null;
      }),
    };
    service = new UploadService(configMock);
    controller = new UploadController(service);
  });

  describe('UploadService', () => {
    it('throws ServiceUnavailableException if Cloudinary is not configured', async () => {
      configMock.get.mockReturnValue(null);
      const unconfiguredService = new UploadService(configMock);

      await expect(
        unconfiguredService.uploadImage(Buffer.from('fake'), 'logos'),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('uploads image stream and resolves url and publicId', async () => {
      const mockResult = {
        secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/logo.png',
        public_id: 'menu-gen/logos/abc123',
      };

      (cloudinary.uploader.upload_stream as any).mockImplementation(
        (options: any, callback: any) => {
          expect(options.folder).toBe('menu-gen/logos');
          expect(options.resource_type).toBe('image');
          const mockStream = {
            on: vi.fn().mockReturnThis(),
            once: vi.fn().mockReturnThis(),
            emit: vi.fn().mockReturnThis(),
            write: vi.fn(),
            end: vi.fn().mockImplementation(() => {
              callback(null, mockResult);
            }),
          };
          return mockStream;
        },
      );

      const result = await service.uploadImage(Buffer.from('test-image'), 'logos');
      expect(result.url).toBe(mockResult.secure_url);
      expect(result.publicId).toBe(mockResult.public_id);
    });

    it('destroys image on deleteImage', async () => {
      (cloudinary.uploader.destroy as any).mockResolvedValue({ result: 'ok' });

      const result = await service.deleteImage('menu-gen/logos/abc123');
      expect(result).toEqual({ success: true, result: 'ok' });
      expect(cloudinary.uploader.destroy).toHaveBeenCalledWith('menu-gen/logos/abc123');
    });
  });

  describe('UploadController', () => {
    it('throws BadRequestException if no file is provided', async () => {
      await expect(
        controller.uploadImage(undefined as any, 'logos'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException for invalid mimetype', async () => {
      const invalidFile = {
        mimetype: 'application/pdf',
        size: 1024,
        buffer: Buffer.from('pdf content'),
      } as Express.Multer.File;

      await expect(
        controller.uploadImage(invalidFile, 'logos'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if file exceeds 2MB', async () => {
      const largeFile = {
        mimetype: 'image/png',
        size: 3 * 1024 * 1024,
        buffer: Buffer.from('large'),
      } as Express.Multer.File;

      await expect(
        controller.uploadImage(largeFile, 'logos'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if folder is not in allowlist', async () => {
      const validFile = {
        mimetype: 'image/png',
        size: 1024,
        buffer: Buffer.from('img'),
      } as Express.Multer.File;

      await expect(
        controller.uploadImage(validFile, 'arbitrary-folder'),
      ).rejects.toThrow(/Invalid folder/);
    });

    it('accepts valid file and folder from allowlist', async () => {
      const validFile = {
        mimetype: 'image/webp',
        size: 2048,
        buffer: Buffer.from('webp content'),
      } as Express.Multer.File;

      const uploadSpy = vi.spyOn(service, 'uploadImage').mockResolvedValue({
        url: 'https://cloudinary.com/test.webp',
        publicId: 'menu-gen/menu-items/item1',
      });

      const result = await controller.uploadImage(validFile, 'menu-items');
      expect(uploadSpy).toHaveBeenCalledWith(validFile.buffer, 'menu-items');
      expect(result.url).toBe('https://cloudinary.com/test.webp');
      expect(result.publicId).toBe('menu-gen/menu-items/item1');
    });

    it('throws BadRequestException if deleteImage is called without publicId', async () => {
      await expect(controller.deleteImage()).rejects.toThrow(BadRequestException);
    });

    it('deletes image via controller', async () => {
      const deleteSpy = vi.spyOn(service, 'deleteImage').mockResolvedValue({
        success: true,
        result: 'ok',
      });

      const result = await controller.deleteImage('sample-id');
      expect(deleteSpy).toHaveBeenCalledWith('sample-id');
      expect(result).toEqual({ success: true, result: 'ok' });
    });
  });
});
