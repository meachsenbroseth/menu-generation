import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';

export interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          return (req?.cookies as Record<string, string>)?.['access_token'] ?? null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') ?? 'fallback_secret',
    });
  }

  async validate(payload: JwtPayload) {
    const row = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        deletedAt: true,
        restaurantId: true,
        planId: true,
        plan: { select: { id: true, name: true, price: true } },
        restaurant: { select: { name: true, slug: true } },
      },
    });

    if (!row || row.deletedAt !== null) {
      return null;
    }

    if (row.status === 'SUSPENDED') {
      throw new UnauthorizedException('Your account has been suspended.');
    }

    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      status: row.status,
      restaurantId: row.restaurantId,
      restaurantName: row.restaurant?.name ?? null,
      restaurantSlug: row.restaurant?.slug ?? null,
      plan: row.plan?.name ?? 'Starter',
      planPrice: row.plan ? Number(row.plan.price) : 0,
    };
  }
}
