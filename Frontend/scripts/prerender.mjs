import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distDir = path.resolve(__dirname, '../dist')

const indexHtmlPath = path.join(distDir, 'index.html')

if (!fs.existsSync(indexHtmlPath)) {
  console.error('[prerender] dist/index.html not found. Run vite build first.')
  process.exit(1)
}

const template = fs.readFileSync(indexHtmlPath, 'utf-8')

// ─── 1. Prerender Landing Page (/) ───────────────────────────────────────────
const landingTitle = 'MenuGen Pro — Smart Digital Menus &amp; QR Ordering for Restaurants in Cambodia'
const landingDesc = 'Create modern, bilingual digital menus with smart QR codes for your restaurant in Cambodia. Instant updates, KHQR payments, dual USD &amp; KHR pricing, and receipt printing without expensive hardware.'
const siteUrl = 'https://menugen.pro'
const ogImage = `${siteUrl}/icons.svg`

const landingHeadTags = `
    <title>${landingTitle}</title>
    <meta name="description" content="${landingDesc}" />
    <link rel="canonical" href="${siteUrl}/" />
    <meta property="og:title" content="${landingTitle}" />
    <meta property="og:description" content="${landingDesc}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:url" content="${siteUrl}/" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="en_US" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${landingTitle}" />
    <meta name="twitter:description" content="${landingDesc}" />
    <meta name="twitter:image" content="${ogImage}" />
`

const landingPrerenderedApp = `
  <div class="landing-page min-h-screen bg-background text-foreground flex flex-col">
    <header class="sticky top-0 z-50 w-full border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href="/" class="flex items-center gap-3">
          <span class="font-bold text-base sm:text-lg tracking-tight text-foreground">MenuGen Pro</span>
        </a>
        <nav class="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it Works</a>
          <a href="#pricing">Pricing</a>
          <a href="/m/demo">Demo Menu</a>
        </nav>
      </div>
    </header>
    <main class="flex-1">
      <section class="py-14 md:py-20 lg:py-28 text-center max-w-4xl mx-auto px-4">
        <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground">
          Modernize Your Restaurant Menu with Smart QR Codes
        </h1>
        <p class="text-xl sm:text-2xl font-semibold text-primary mt-2">
          ធ្វើឱ្យម៉ឺនុយភោជនីយដ្ឋានរបស់អ្នកកាន់តែទំនើបជាមួយ QR Code ឆ្លាតវៃ
        </p>
        <p class="text-base sm:text-lg text-muted-foreground mt-4 max-w-2xl mx-auto">
          ${landingDesc}
        </p>
      </section>
    </main>
    <footer class="border-t border-border/80 py-8 text-center text-xs text-muted-foreground">
      <p>© ${new Date().getFullYear()} MenuGen Pro. All rights reserved. Phnom Penh, Cambodia 🇰🇭</p>
    </footer>
  </div>
`

let prerenderedLanding = template.replace(
  /<title>.*?<\/title>/,
  landingHeadTags.trim(),
)
prerenderedLanding = prerenderedLanding.replace(
  '<div id="app"></div>',
  `<div id="app">${landingPrerenderedApp}</div>`,
)

fs.writeFileSync(indexHtmlPath, prerenderedLanding, 'utf-8')
console.log('[prerender] Prerendered / -> dist/index.html')

// ─── 2. Prerender Known Slugs (/m/:slug) ──────────────────────────────────────
const knownSlugs = [
  {
    slug: 'demo',
    name: 'Mekong Bistro',
    address: '123 Riverside Blvd, Phnom Penh, Cambodia',
    phone: '+855 23 888 999',
    cuisine: ['Khmer', 'Asian Fusion'],
    categories: [
      {
        name: 'Signature Dishes',
        items: [
          {
            name: 'Fish Amok / អាម៉ុកត្រី',
            desc: 'Traditional Khmer steamed fish curry in banana leaf with fragrant kroeung and coconut cream.',
            priceUsd: 6.5,
            priceKhr: 26000,
          },
          {
            name: 'Lok Lak Beef / ឡុកឡាក់សាច់គោ',
            desc: 'Wok-tossed marinated tender beef cubes served with crisp lettuce, fresh tomato, and lime-pepper dip.',
            priceUsd: 7.0,
            priceKhr: 28000,
          },
        ],
      },
      {
        name: 'Beverages',
        items: [
          {
            name: 'Iced Milk Coffee / កាហ្វេទឹកដោះគោទឹកកក',
            desc: 'Strong brewed dark roast coffee with sweet condensed milk over crushed ice.',
            priceUsd: 2.0,
            priceKhr: 8000,
          },
          {
            name: 'Fresh Coconut / ទឹកដូងស្រស់',
            desc: 'Chilled whole fresh sweet coconut.',
            priceUsd: 2.5,
            priceKhr: 10000,
          },
        ],
      },
    ],
  },
]

for (const r of knownSlugs) {
  const menuUrl = `${siteUrl}/m/${r.slug}`
  const menuTitle = `${r.name} Menu | MenuGen Pro`
  const menuDesc = `${r.name} — ${r.address}. Tel: ${r.phone}. Browse our bilingual digital menu, dual USD and KHR prices, and special offerings.`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: r.name,
    url: menuUrl,
    image: ogImage,
    telephone: r.phone,
    servesCuisine: r.cuisine,
    address: {
      '@type': 'PostalAddress',
      streetAddress: r.address,
      addressCountry: 'KH',
    },
    hasMenu: {
      '@type': 'Menu',
      name: `${r.name} Menu`,
      hasMenuSection: r.categories.map((c) => ({
        '@type': 'MenuSection',
        name: c.name,
        hasMenuItem: c.items.map((item) => ({
          '@type': 'MenuItem',
          name: item.name,
          description: item.desc,
          offers: {
            '@type': 'Offer',
            price: item.priceUsd.toFixed(2),
            priceCurrency: 'USD',
          },
        })),
      })),
    },
  }

  const menuHeadTags = `
    <title>${menuTitle}</title>
    <meta name="description" content="${menuDesc}" />
    <link rel="canonical" href="${menuUrl}" />
    <meta property="og:title" content="${menuTitle}" />
    <meta property="og:description" content="${menuDesc}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:url" content="${menuUrl}" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${menuTitle}" />
    <meta name="twitter:description" content="${menuDesc}" />
    <meta name="twitter:image" content="${ogImage}" />
    <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
    </script>
`

  const menuAppHtml = `
  <div class="customer-menu min-h-screen bg-background text-foreground pb-20">
    <header class="sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur-xl">
      <div class="mx-auto max-w-xl px-4 py-3 flex items-center justify-between gap-3">
        <h1 class="text-base sm:text-lg font-bold tracking-tight text-foreground truncate">
          ${r.name}
        </h1>
      </div>
      <div class="mx-auto max-w-xl px-4">
        <nav class="flex gap-5 overflow-x-auto border-t border-border/40 pt-2 text-sm font-medium">
          <span class="text-primary font-bold">All</span>
          ${r.categories.map((c) => `<span>${c.name}</span>`).join('')}
        </nav>
      </div>
    </header>
    <main class="mx-auto max-w-xl px-4 py-6 space-y-8">
      ${r.categories
        .map(
          (c) => `
      <section class="space-y-4">
        <div class="flex items-center gap-3 pt-1">
          <h2 class="text-base sm:text-lg font-bold tracking-tight text-foreground">${c.name}</h2>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
          ${c.items
            .map(
              (item) => `
          <article class="rounded-3xl border border-border/60 bg-card p-5 space-y-3">
            <h3 class="font-bold text-sm sm:text-base text-foreground">${item.name}</h3>
            <p class="text-xs text-muted-foreground">${item.desc}</p>
            <div class="flex items-center justify-between pt-2 border-t border-border/40">
              <span class="font-bold text-primary">$${item.priceUsd.toFixed(2)}</span>
              <span class="text-xs text-muted-foreground">${item.priceKhr.toLocaleString()} KHR</span>
            </div>
          </article>
          `,
            )
            .join('')}
        </div>
      </section>
      `,
        )
        .join('')}
    </main>
    <footer class="mx-auto max-w-xl px-4 pt-8 pb-10 border-t border-border/50 text-center space-y-2">
      <p class="font-bold text-sm text-foreground">${r.name}</p>
      <p class="text-xs text-muted-foreground">${r.address}</p>
      <p class="text-xs text-muted-foreground">Tel: ${r.phone}</p>
    </footer>
  </div>
`

  let prerenderedMenu = template.replace(
    /<title>.*?<\/title>/,
    menuHeadTags.trim(),
  )
  prerenderedMenu = prerenderedMenu.replace(
    '<div id="app"></div>',
    `<div id="app">${menuAppHtml}</div>`,
  )

  const outDir = path.join(distDir, 'm', r.slug)
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'index.html'), prerenderedMenu, 'utf-8')
  console.log(`[prerender] Prerendered /m/${r.slug} -> dist/m/${r.slug}/index.html`)
}

console.log('[prerender] Prerendering complete!')
