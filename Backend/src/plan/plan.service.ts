import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PublicPlanDto {
  id: string;
  name: string;
  price: number;
  billingInterval: string;
  description: string | null;
  maxMenuItems: number;
  maxBannerSlides: number;
  hasInvoicing: boolean;
  features: string[];
  isPopular: boolean;
}

@Injectable()
export class PlanService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicPlans(): Promise<PublicPlanDto[]> {
    const plans = await this.prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });

    return plans.map((p) => {
      const price = Number(p.price);

      const features: string[] = [
        `Up to ${p.maxMenuItems} Menu Items`,
        `${p.maxBannerSlides} Table Banner Slide${p.maxBannerSlides > 1 ? 's' : ''}`,
        'Dual USD ($) & KHR (៛) Display',
        'Public /m/:slug Mobile Menu',
        p.hasInvoicing ? 'POS Invoicing & Receipts' : 'Standard Digital Menu',
        price > 0 ? 'Batch QR Generator (1 to 50 Tables)' : 'Printable Table QR Code',
        price > 0 ? 'Fast Priority Support (Telegram)' : 'Standard Community Support',
      ];

      return {
        id: p.id,
        name: p.name,
        price,
        billingInterval: p.billingInterval || 'month',
        description: p.description,
        maxMenuItems: p.maxMenuItems,
        maxBannerSlides: p.maxBannerSlides,
        hasInvoicing: p.hasInvoicing,
        features,
        isPopular:
          p.name.toLowerCase().includes('pro') ||
          p.name.toLowerCase().includes('grow') ||
          price > 0,
      };
    });
  }
}
