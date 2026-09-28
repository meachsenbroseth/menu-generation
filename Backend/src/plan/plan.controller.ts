import { Controller, Get } from '@nestjs/common';
import { PlanService } from './plan.service.js';

@Controller('plans')
export class PlanController {
  constructor(private readonly planService: PlanService) {}

  @Get()
  async getPublicPlans() {
    return this.planService.getPublicPlans();
  }
}
