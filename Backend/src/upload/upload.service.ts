import {
  Injectable,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { Readable } from 'node:stream';

@Injectable()
export class UploadService {
  constructor(private readonly config: ConfigService) {}

  private isConfigured(): boolean {
    const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET');
    return Boolean(cloudName && apiKey && apiSecret);
  }

  async uploadImage(
    fileBuffer: Buffer,
    folder: string,
  ): Promise<{ url: string; publicId: string }> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Backend/.env',
      );
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `menu-gen/${folder}`,
          resource_type: 'image',
        },
        (error, result?: UploadApiResponse) => {
          if (error) {
            return reject(
              new BadRequestException(
                error.message || 'Image upload to Cloudinary failed.',
              ),
            );
          }
          if (!result) {
            return reject(
              new BadRequestException('Image upload failed: no result returned.'),
            );
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      Readable.from(fileBuffer).pipe(uploadStream);
    });
  }

  async deleteImage(publicId: string): Promise<{ success: boolean; result: string }> {
    if (!this.isConfigured()) {
      return { success: false, result: 'not_configured' };
    }

    try {
      const res = await cloudinary.uploader.destroy(publicId);
      return {
        success: res?.result === 'ok',
        result: res?.result ?? 'unknown',
      };
    } catch (err: any) {
      throw new BadRequestException(
        err.message || 'Failed to delete image from Cloudinary.',
      );
    }
  }
}
