import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PlanService } from './plan.service.js';

describe('PlanService', () => {
  let service: PlanService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      plan: {
        findMany: vi.fn(),
      },
    };
    service = new PlanService(mockPrisma);
  });

  it('should return public plans sorted by price without internal fields', async () => {
    mockPrisma.plan.findMany.mockResolvedValue([
      {
        id: 'plan-1',
        name: 'Starter',
        price: '0',
        billingInterval: 'month',
        description: 'Free forever plan',
        maxMenuItems: 20,
        maxBannerSlides: 3,
        isActive: true,
        hasInvoicing: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'plan-2',
        name: 'Grow',
        price: '19',
        billingInterval: 'month',
        description: 'Professional growth plan',
        maxMenuItems: 500,
        maxBannerSlides: 10,
        isActive: true,
        hasInvoicing: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const result = await service.getPublicPlans();

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('plan-1');
    expect(result[0].price).toBe(0);
    expect(result[0].isPopular).toBe(false);
    expect(result[0].features).toBeInstanceOf(Array);
    expect((result[0] as any).createdAt).toBeUndefined();

    expect(result[1].id).toBe('plan-2');
    expect(result[1].price).toBe(19);
    expect(result[1].isPopular).toBe(true);
    expect(result[1].features).toContain('Up to 500 Menu Items');
  });
});
