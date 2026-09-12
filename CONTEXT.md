# MenuGen Pro — Project Context

> **For agents**: Read this file before touching anything. It is the single source of truth for conventions, architecture decisions, current state, and gotchas.

---

## 1. What This Project Is

**MenuGen Pro** is a bilingual (English / Khmer) restaurant SaaS platform targeting Cambodian restaurants. It is a monorepo with two independent apps:

| App | Path | Purpose |
|-----|------|---------|
| Backend | `Backend/` | NestJS REST API + PostgreSQL via Prisma |
| Frontend | `Frontend/` | Vue 3 SPA — restaurant owner dashboard + public customer menu |

The platform lets restaurant owners:
- Manage menu categories & items
- Generate POS-style invoices with KHQR / Cash / Card payment and 10% VAT
- Create print-ready QR codes linking to a public customer-facing menu
- Manage their account & settings

Customers can browse a public menu at `/m/:restaurantSlug` with dual-currency pricing (USD + KHR).

---

## 2. Repository Layout

```
menu-gen/
├── Backend/          # NestJS API
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── app.controller.ts
│   │   └── app.service.ts
│   ├── prisma/
│   │   └── schema.prisma   # PostgreSQL schema (mostly empty — needs models)
│   ├── prisma7.config.ts
│   ├── .env                # PORT=8080, DATABASE_URL=postgresql://...
│   ├── nest-cli.json
│   ├── package.json
│   └── tsconfig.json
│
└── Frontend/         # Vue 3 SPA
    ├── src/
    │   ├── App.vue
    │   ├── main.ts
    │   ├── style.css
    │   ├── views/            # Page-level components
    │   ├── components/       # Reusable + shadcn-vue UI primitives
    │   ├── composables/      # Reactive logic hooks
    │   ├── layouts/          # DashboardLayout, AuthLayout, CustomerMenuLayout
    │   ├── router/           # index.ts — all routes defined here
    │   ├── api/              # EMPTY — not wired yet
    │   ├── services/         # EMPTY — not wired yet
    │   ├── stores/           # EMPTY — no Pinia stores yet
    │   └── types/            # EMPTY — types defined inline per file
    ├── components.json       # shadcn-vue config
    ├── vite.config.ts
    └── package.json
```

---

## 3. Tech Stack

### Backend
| Concern | Library / Version |
|---------|------------------|
| Framework | NestJS `^12.0.1` (ESM, TypeScript) |
| Database | PostgreSQL via Prisma `^7.10.0` + `@prisma/adapter-pg` |
| Config | `@nestjs/config` (reads `.env`) |
| HTTP | Express (`@nestjs/platform-express`) |
| Testing | Vitest `^4.1.2` + Supertest |
| Linting | oxlint |
| Port | `8080` (from `.env PORT=8080`) |

### Frontend
| Concern | Library / Version |
|---------|------------------|
| Framework | Vue 3 `^3.5.38` + TypeScript `~6.0.2` |
| Build | Vite `^8.1.0` + `@vitejs/plugin-vue` |
| Routing | vue-router `^5.1.0` (`createWebHistory`) |
| CSS | Tailwind CSS **v4** (`^4.3.2`) via `@tailwindcss/vite` + `tw-animate-css` |
| UI Components | shadcn-vue (style: `new-york`, base color: `neutral`, CSS variables) |
| Headless primitives | Reka UI `^2.10.1` |
| Icons | `@lucide/vue` `^1.23.0` |
| Composable utils | `@vueuse/core` `^14.3.0` |
| QR generation | `qrcode` `^1.5.4` |
| Toasts | `vue-sonner` `^2.0.9` |
| Class merging | `clsx` + `tailwind-merge` + `class-variance-authority` |

---

## 4. Frontend — Routes & Views

| Route | View File | Layout |
|-------|-----------|--------|
| `/dashboard` | `views/dashboard.vue` | DashboardLayout |
| `/menu` | `views/menu.vue` | DashboardLayout |
| `/invoice` | `views/invoice.vue` | DashboardLayout |
| `/account` | `views/AccountView.vue` | DashboardLayout |
| `/settings` | `views/SettingsView.vue` | DashboardLayout |
| `/qr-codes` | `views/QrGeneratorView.vue` | DashboardLayout |
| `/m/:restaurantSlug` | `views/CustomerMenu.vue` | CustomerMenuLayout |
| `/login` | `views/LoginView.vue` | (bare, guest-only) |
| `/register` | `views/RegisterView.vue` | (bare, guest-only) |

**Missing routes** (linked in UI but no route defined):
- `/forgot-password` — linked from LoginView
- `/billing` — linked from AppSidebar user dropdown

---

## 5. Frontend — Components

### Custom Components (`src/components/`)
| File | Purpose |
|------|---------|
| `AppSidebar.vue` | Collapsible sidebar nav; auth user **hardcoded** here (line ~220) |
| `InvoiceBuilderView.vue` | Catalog search, line-item management, totals |
| `PosReceiptView.vue` | Print-ready receipt view |

### shadcn-vue UI Primitives (`src/components/ui/`)
Available: `alert-dialog`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `label`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `sonner`, `switch`, `textarea`, `tooltip`

---

## 6. Frontend — Composables

| File | What it does |
|------|-------------|
| `useInvoiceBuilder.ts` | Reactive invoice state, catalog filtering, qty management, KHR/USD formatting, 10% VAT, rounding to nearest 100 KHR |
| `useTheme.ts` | Theme toggling logic |

---

## 7. Frontend — Key Conventions

- **Script setup**: All Vue SFCs use `<script setup lang="ts">`.
- **Path alias**: `@/` maps to `src/`.
- **UI primitives**: Each shadcn component lives in `src/components/ui/{name}/` with an `index.ts` barrel export.
- **No Pinia** — state is local `ref`/`reactive` per component. `src/stores/` is empty.
- **No shared types** — `src/types/` is empty. Types defined inline. `MenuItem` appears in 3 places with differing shapes (watch for drift): `menu.vue`, `CustomerMenu.vue`, `useInvoiceBuilder.ts`.
- **No API layer** — `src/api/` and `src/services/` are empty. All API calls are stubs: `await new Promise(resolve => setTimeout(resolve, 700))`. `TODO` comments indicate expected NestJS endpoints.
- **Currency**: USD as `$X.XX`, KHR via `toLocaleString('en-US')` (comma-separated thousands — deliberate, not a bug).
- **Tax**: 10% VAT hardcoded in `useInvoiceBuilder.ts` (`taxRate = 0.1`). KHR total rounded to nearest 100 KHR.
- **CSS**: Tailwind v4 `@theme inline` + `@layer base`. CSS variables for all colors. Avoid `<style scoped>` except `CustomerMenu.vue` which intentionally overrides `--primary` to deep forest green `#1B4332`.
- **Image uploads**: Use `URL.createObjectURL` (blob URLs only). No backend upload endpoint exists yet.
- **QR batch cap**: 50 tables max (`safeTo` limit in `QrGeneratorView.vue:356`).

---

## 8. Backend — Current State

The backend is a **fresh NestJS scaffold** — almost nothing is built yet:

- `AppModule` only imports `ConfigModule.forRoot()`.
- `AppController` has a single `GET /` health-check.
- `AppService` returns `'Hello World!'`.
- **Prisma schema is empty** — no models defined. Database: PostgreSQL (`menu_gen_api` DB, local).
- **No modules, no controllers, no services** beyond the app root.

### Environment (`.env`)
```
PORT=8080
DATABASE_URL="postgresql://postgres:1213@localhost:5432/menu_gen_api?schema=public"
```

### Running the Backend
```bash
cd Backend
npm install
npm run start:dev   # watch mode on port 8080
```

---

## 9. Frontend — Current State of Features

| Feature | Status |
|---------|--------|
| Menu management (`/menu`) | ✅ Fully built — CRUD categories + items, image upload (blob), category filters |
| Invoice generation (`/invoice`) | ✅ Fully built — catalog search, line items, KHR/USD totals, POS receipt + print |
| QR code generator (`/qr-codes`) | ✅ Fully built — single/batch QR (1–50 tables), color picker, logo overlay, PNG download, print |
| Public customer menu (`/m/:slug`) | ✅ Fully built — bilingual EN/KH, dual pricing, sticky tabs, hero banner, tag badges |
| Account management (`/account`) | ✅ Fully built — profile edit, password change, avatar, account deletion dialog |
| Auth UI (`/login`, `/register`) | ✅ UI only — forms with validation/loading, forgot-password non-functional |
| Settings (`/settings`) | ✅ UI built |
| Dashboard (`/dashboard`) | ⚠️ Placeholder only |
| API integration | ❌ Not started — all stubs |
| Auth / session state | ❌ Mocked inline in `AppSidebar.vue` — no real auth flow |
| Pinia stores | ❌ Not created |
| Backend API endpoints | ❌ Not created |
| Database schema | ❌ Empty Prisma schema |

---

## 10. What Needs to Be Built (Next Steps)

1. **Prisma schema** — define models: `User`, `Restaurant`, `Category`, `MenuItem`, `Invoice`, `InvoiceItem`
2. **NestJS modules** — `AuthModule`, `MenuModule`, `InvoiceModule`, `QrModule`, `AccountModule`
3. **API endpoints** — map to existing frontend `TODO` comments
4. **Frontend API layer** — populate `src/api/` and `src/services/`
5. **Pinia stores** — create `src/stores/auth.ts`, `src/stores/menu.ts`, etc.
6. **Shared types** — create `src/types/index.ts` to consolidate `MenuItem` and other drifted types
7. **Real auth** — JWT or session-based, wire into `AppSidebar.vue` and router guards
8. **Missing routes** — `/forgot-password`, `/billing`

---

## 11. Dev Commands

### Backend
```bash
cd Backend
npm run start:dev       # NestJS watch mode (port 8080)
npm run test            # vitest unit tests
npm run test:e2e        # e2e tests
npm run lint            # oxlint
```

### Frontend
```bash
cd Frontend
npm run dev             # Vite dev server
npm run build           # production build
npm run type-check      # vue-tsc
```

---

## 12. Agent Notes & Gotchas

- **`CustomerMenu.vue` scoped `--primary`**: Intentionally overrides global `--primary` to `#1B4332` (deep forest green). Do not remove the `<style scoped>` block.
- **Tailwind v4**: Uses `@theme inline` syntax — not the v3 `tailwind.config.js`. Do not add a `tailwind.config.js`.
- **ESM backend**: `package.json` has `"type": "module"`. All NestJS imports use `.js` extension even for `.ts` source files (NestJS ESM convention). Do not change this.
- **Prisma v7**: Uses `prisma7.config.ts` (not `prisma.config.ts`). Output goes to `src/generated/prisma`.
- **`src/api/`, `src/services/`, `src/stores/`, `src/types/`**: All empty directories. Do not assume they have contents.
- **`MenuItem` type drift**: Three definitions exist. Consolidate into `src/types/index.ts` before adding more.
- **Auth user is hardcoded** in `AppSidebar.vue` around line 220.
- **`router-link` to `/forgot-password`** in `LoginView.vue` and `/billing` in `AppSidebar.vue` have no route — they will 404.
- **KHR locale**: Uses `en-US` number formatting (comma thousands separator), not Khmer locale. This is deliberate.
