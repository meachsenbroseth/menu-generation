import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SitemapService {
  private cachedXml: string | null = null;
  private lastGeneratedAt: Date | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  public invalidateCache(): void {
    this.cachedXml = null;
    this.lastGeneratedAt = null;
  }

  async generateSitemapXml(): Promise<string> {
    if (this.cachedXml) {
      return this.cachedXml;
    }

    const frontendBaseUrl =
      this.configService.get<string>('FRONTEND_URL') || 'https://menugen.pro';

    const restaurants = await this.prisma.restaurant.findMany({
      where: {
        owner: {
          status: 'ACTIVE',
          deletedAt: null,
        },
      },
      select: {
        slug: true,
        updatedAt: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    const urls: string[] = [
      `  <url>
    <loc>${this.escapeXml(frontendBaseUrl)}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`,
    ];

    for (const r of restaurants) {
      if (!r.slug) continue;
      const lastmod = r.updatedAt ? r.updatedAt.toISOString().split('T')[0] : '';
      urls.push(`  <url>
    <loc>${this.escapeXml(frontendBaseUrl)}/m/${this.escapeXml(r.slug)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

    this.cachedXml = xml;
    this.lastGeneratedAt = new Date();
    return xml;
  }

  private escapeXml(unsafe: string): string {
    return unsafe.replace(/[<>&'"]/g, (c) => {
      switch (c) {
        case '<':
          return '&lt;';
        case '>':
          return '&gt;';
        case '&':
          return '&amp;';
        case '\'':
          return '&apos;';
        case '"':
          return '&quot;';
        default:
          return c;
      }
    });
  }
}
