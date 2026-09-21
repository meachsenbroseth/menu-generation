import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import * as bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { MailerService } from '../mailer/mailer.service.js';

const BCRYPT_ROUNDS = 12;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
const COOKIE_BASE = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
};

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function generateToken(): string {
  return randomBytes(48).toString('hex');
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mailer: MailerService,
  ) {}

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  // ─── register ────────────────────────────────────────────────────────────────
  async register(
    email: string,
    password: string,
    name: string,
    restaurantName: string,
    res: Response,
  ) {
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Email already in use.');

    const passwordHash = await this.hashPassword(password);

    // Build unique slug
    let slug = slugify(restaurantName);
    const count = await this.prisma.restaurant.count({ where: { slug: { startsWith: slug } } });
    if (count > 0) slug = `${slug}-${count}`;

    // Interactive transaction using the raw client to ensure atomicity
    const result = await this.prisma.client.$transaction(async (tx: any) => {
      let starterPlan = await tx.plan.findUnique({ where: { name: 'Starter' } });
      if (!starterPlan) {
        starterPlan = await tx.plan.create({
          data: { name: 'Starter', price: 0, description: 'Free forever plan', maxMenuItems: 20, maxBannerSlides: 3, hasInvoicing: false },
        });
      }

      const newUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          name,
          planId: starterPlan.id,
        },
      });
      const restaurant = await tx.restaurant.create({
        data: { name: restaurantName, slug, ownerId: newUser.id },
      });
      const updatedUser = await tx.user.update({
        where: { id: newUser.id },
        data: { restaurantId: restaurant.id },
        include: { plan: true },
      });
      return { user: updatedUser, restaurant };
    });

    const plan = result.user.plan
      ? {
          id: result.user.plan.id,
          name: result.user.plan.name,
          price: Number(result.user.plan.price),
          maxMenuItems: result.user.plan.maxMenuItems,
          maxBannerSlides: result.user.plan.maxBannerSlides,
          hasInvoicing: result.user.plan.hasInvoicing,
        }
      : null;

    await this.issueTokens(result.user, res);
    return {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
      status: result.user.status,
      plan,
      planPrice: plan ? plan.price : 0,
      maxMenuItems: plan ? plan.maxMenuItems : null,
      maxBannerSlides: plan ? plan.maxBannerSlides : null,
      hasInvoicing: plan ? plan.hasInvoicing : false,
      restaurantId: result.user.restaurantId,
      restaurantName: result.restaurant.name,
      restaurantSlug: result.restaurant.slug,
    };
  }

  // ─── login ───────────────────────────────────────────────────────────────────
  async login(email: string, password: string, res: Response) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        restaurant: { select: { name: true, slug: true } },
        plan: { select: { id: true, name: true, price: true, maxMenuItems: true, maxBannerSlides: true, hasInvoicing: true } },
      },
    });
    if (!user || user.deletedAt !== null) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (user.status === 'SUSPENDED') {
      throw new UnauthorizedException('Your account has been suspended. Please contact support.');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid email or password.');

    const plan = user.plan
      ? {
          id: user.plan.id,
          name: user.plan.name,
          price: Number(user.plan.price),
          maxMenuItems: user.plan.maxMenuItems,
          maxBannerSlides: user.plan.maxBannerSlides,
          hasInvoicing: user.plan.hasInvoicing,
        }
      : null;

    await this.issueTokens(user, res);
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      plan,
      planPrice: plan ? plan.price : 0,
      maxMenuItems: plan ? plan.maxMenuItems : null,
      maxBannerSlides: plan ? plan.maxBannerSlides : null,
      hasInvoicing: plan ? plan.hasInvoicing : false,
      restaurantId: user.restaurantId,
      restaurantName: user.restaurant?.name ?? null,
      restaurantSlug: user.restaurant?.slug ?? null,
    };
  }

  // ─── issueTokens ─────────────────────────────────────────────────────────────
  async issueTokens(user: { id: string; email: string }, res: Response) {
    const secret = this.config.get<string>('JWT_SECRET') ?? 'fallback_secret';

    // 15-minute access JWT
    const accessToken = this.jwt.sign(
      { sub: user.id, email: user.email },
      { secret, expiresIn: '15m' },
    );

    // Opaque refresh token — store its SHA-256 hash
    const rawRefresh = generateToken();
    const tokenHash = sha256(rawRefresh);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    res.cookie('access_token', accessToken, { ...COOKIE_BASE, maxAge: 15 * 60 * 1000 });
    res.cookie('refresh_token', rawRefresh, { ...COOKIE_BASE, maxAge: REFRESH_TOKEN_TTL_MS });
  }

  // ─── refresh ─────────────────────────────────────────────────────────────────
  async refresh(rawToken: string, res: Response) {
    const tokenHash = sha256(rawToken);
    const record = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!record || record.revokedAt || record.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    // Revoke current token (rotation)
    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: record.userId } });
    if (user.deletedAt !== null || user.status === 'SUSPENDED') {
      throw new UnauthorizedException('Invalid or suspended user account.');
    }

    await this.issueTokens(user, res);
    return { ok: true };
  }

  // ─── logout ──────────────────────────────────────────────────────────────────
  async logout(rawToken: string | undefined, res: Response) {
    if (rawToken) {
      const tokenHash = sha256(rawToken);
      await this.prisma.refreshToken
        .update({ where: { tokenHash }, data: { revokedAt: new Date() } })
        .catch(() => { /* token not found — ignore */ });
    }

    res.clearCookie('access_token', COOKIE_BASE);
    res.clearCookie('refresh_token', COOKIE_BASE);
    return { ok: true };
  }

  // ─── forgotPassword ──────────────────────────────────────────────────────────
  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    // Always return 200 — no user enumeration
    if (!user) return { ok: true };

    const rawToken = generateToken();
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await this.prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    await this.mailer.sendPasswordResetEmail(email, rawToken);
    return { ok: true };
  }

  // ─── resetPassword ───────────────────────────────────────────────────────────
  async resetPassword(rawToken: string, newPassword: string, res: Response) {
    const tokenHash = sha256(rawToken);
    const record = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException('This reset link is invalid or has expired.');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    // Batch transaction: update password, mark token used, revoke all refresh tokens
    await this.prisma.client.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      this.prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    // Clear any active session cookies so user must re-login
    res.clearCookie('access_token', COOKIE_BASE);
    res.clearCookie('refresh_token', COOKIE_BASE);

    return { ok: true };
  }
}
