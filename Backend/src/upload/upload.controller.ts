import {
  Controller,
  Post,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Body,
  Query,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UploadService } from './upload.service.js';

const ALLOWED_FOLDERS = ['menu-items', 'logos', 'avatars', 'banners'] as const;
type AllowedFolder = (typeof ALLOWED_FOLDERS)[number];

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

@Controller('upload')
@UseGuards(JwtAuthGuard)
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('image')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Body('folder') bodyFolder?: string,
    @Query('folder') queryFolder?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No image file provided.');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        'Invalid file type. Only JPG, PNG, and WEBP images are allowed.',
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File size exceeds the 2MB limit.');
    }

    const targetFolder = (bodyFolder || queryFolder || '').trim();
    if (!ALLOWED_FOLDERS.includes(targetFolder as AllowedFolder)) {
      throw new BadRequestException(
        `Invalid folder. Allowed folders: ${ALLOWED_FOLDERS.join(', ')}`,
      );
    }

    return this.uploadService.uploadImage(file.buffer, targetFolder);
  }

  @Delete('image')
  @HttpCode(HttpStatus.OK)
  async deleteImage(
    @Body('publicId') bodyPublicId?: string,
    @Query('publicId') queryPublicId?: string,
  ) {
    const publicId = (bodyPublicId || queryPublicId || '').trim();
    if (!publicId) {
      throw new BadRequestException('publicId is required for image deletion.');
    }

    return this.uploadService.deleteImage(publicId);
  }
}
