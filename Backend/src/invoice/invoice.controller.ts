import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  UseGuards,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { InvoiceService } from './invoice.service.js';
import { CreateInvoiceDto } from './dto/create-invoice.dto.js';

@Controller('invoice')
@UseGuards(JwtAuthGuard)
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  private getRestaurantId(req: Request): string {
    const user = (req.user as any);
    if (user?.role === 'ADMIN') {
      throw new ForbiddenException('Admin users cannot access restaurant features.');
    }
    const restaurantId = user?.restaurantId;
    if (!restaurantId) {
      throw new ForbiddenException('No restaurant associated with this user.');
    }
    if (user?.plan && user.plan.hasInvoicing === false) {
      throw new ForbiddenException('Invoicing is not included in your current plan. Upgrade to Grow to unlock.');
    }
    return restaurantId;
  }

  @Get('catalog')
  async getCatalog(@Req() req: Request) {
    const restaurantId = this.getRestaurantId(req);
    return this.invoiceService.getCatalog(restaurantId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createInvoice(@Req() req: Request, @Body() dto: CreateInvoiceDto) {
    const restaurantId = this.getRestaurantId(req);
    return this.invoiceService.createInvoice(restaurantId, dto);
  }

  @Get()
  async getInvoices(@Req() req: Request) {
    const restaurantId = this.getRestaurantId(req);
    return this.invoiceService.getInvoices(restaurantId);
  }

  @Get(':id')
  async getInvoiceById(@Req() req: Request, @Param('id') id: string) {
    const restaurantId = this.getRestaurantId(req);
    return this.invoiceService.getInvoiceById(restaurantId, id);
  }
}
