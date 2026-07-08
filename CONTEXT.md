# Context: MenuGen Pro

## What this project is
A bilingual (English/Khmer) restaurant SaaS app for Cambodian restaurants. It lets restaurant owners manage their menu items and categories, generate POS-style invoices with KHQR/Cash/Card payment and 10% VAT, create print-ready QR codes linking to a public customer-facing menu, and manage their account. The customer-facing menu is a separate public route (`/m/:restaurantSlug`) showing items with dual-currency pricing (USD + KHR).

## Tech stack
- **Vue 3** (^3.5.38) + **TypeScript** (~6.0.2)
- **Vite** (^8.1.0) with `@vitejs/plugin-vue` (^6.0.7)
- **vue-router** (^5.1.0) with `createWebHistory`
- **Tailwind CSS** v4 (^4.3.2) via `@tailwindcss/vite` + `tw-animate-css` (^1.4.0)
- **shadcn-vue** (style: `new-york`, base color: `neutral`, CSS variables enabled)
- **Reka UI** (^2.10.1) — headless UI primitives
- **@lucide/vue** (^1.23.0) — icons
- **@vueuse/core** (^14.3.0) — Vue composable utilities
- **qrcode** (^1.5.4) — QR generation on canvas
- **vue-sonner** (^2.0.9) — toast notifications
- **class-variance-authority** (^0.7.1) + **clsx** (^2.1.1) + **tailwind-merge** (^3.6.0) — CVA class merging
- **vue-tsc** (^3.3.5), **vite-tsconfig-paths** (^6.1.1)

## Folder structure
- `src/views/` — Page-level components per route (dashboard, menu, invoice, qr-codes, account, login, register, customer-menu)
- `src/components/` — Reusable components: `AppSidebar`, `InvoiceBuilderView`, `PosReceiptView`, plus shadcn-ui primitives under `ui/{component-name}/`
- `src/composables/` — `useInvoiceBuilder.ts`: reactive invoice state, catalog filtering, quantity management, KHR formatting, rounding logic
- `src/layouts/` — `DashboardLayout` (sidebar+header+router-view), `AuthLayout` (split-pane for login/register), `CustomerMenuLayout` (bare wrapper for public menu)
- `src/lib/` — `utils.ts` exporting `cn()` via `clsx` + `tailwind-merge`
- `src/router/` — `index.ts` with all route definitions
- `src/assets/` — Static images (hero.png, SVG logos)

## Conventions
- **Components**: PascalCase `.vue` files, script setup with `<script setup lang="ts">`. Imports use `@/` alias.
- **UI primitives**: shadcn-vue convention — each component in `src/components/ui/{name}/` with an `index.ts` barrel export.
- **Composables**: camelCase `use*` functions in `src/composables/` — `useInvoiceBuilder.ts`.
- **Views**: PascalCase for account/login/register, lowercase for dashboard/invoice/menu. Not uniformly one way.
- **API calls**: Not yet wired. Stubs use `await new Promise(resolve => setTimeout(resolve, 700))`. TODO comments call out the expected Laravel endpoint (`api.post('/login')`, `api.delete('/account')`, etc.).
- **Types/interfaces**: Defined inline per-component or composable. No shared `src/types/` directory.
- **No Pinia stores** exist yet. State is local `ref`/`reactive`. Auth user/hardcoded in `AppSidebar.vue`.
- **Currency**: Dual display. KHR formatted with `toLocaleString('en-US')`. USD formatted as `$X.XX`.
- **Tax**: 10% VAT hardcoded in `useInvoiceBuilder.ts` (`taxRate = 0.1`). Rounding: total rounded to nearest 100 KHR.
- **CSS**: Tailwind v4 `@theme inline` and `@layer base`. CSS variables for all colors. No `<style scoped>` except `CustomerMenu.vue` which sets its own scoped `--primary`.

## Key features already built
- **Menu management** (`/menu`): CRUD for categories and items, image upload (blob URL), category filtering, item count badges
- **Invoice generation** (`/invoice`): search + category-filtered catalog, add/remove line items, qty management, KHR subtotal/tax/total/rounding, POS-style receipt with print support
- **QR code generator** (`/qr-codes`): auto-generated public menu URL per restaurant slug, single/batch table QR codes (1–50), foreground/background color picker, size slider (400–1200px), logo overlay with backing, label text, error correction level, download individual/all as PNG, print all
- **Public customer menu** (`/m/:restaurantSlug`): bilingual (EN/KH) items, dual pricing, sticky category tabs, hero banner, tag badges (Best Seller, Spicy, Chef's Choice), responsive grid
- **Account management** (`/account`): profile edit (name, email, phone, restaurant name, avatar), password change, account deletion with confirmation dialog
- **Auth UI** (`/login`, `/register`): minimal forms with show/hide password, validation, loading states, forgot-password link (non-functional)
- **Dashboard** (`/dashboard`): placeholder page
- **Sidebar navigation**: collapsible sidebar via shadcn-vue Sidebar, breadcrumb driven by `route.meta.breadcrumb`, user dropdown with Account/Billing/Logout

## Open items / TODO
-

## Notes for the agent
- **No Pinia stores** exist yet. Auth state is mocked inline (`AppSidebar.vue:220`). API calls are stubs with `TODO` comments pointing to Laravel endpoint conventions.
- **No shared types file**. Types are inline per-file. `MenuItem` type appears in 3 places (menu.vue, CustomerMenu.vue, useInvoiceBuilder.ts) with different shapes — watch for drift.
- **`CustomerMenu.vue`** uses a scoped `--primary` CSS variable (deep forest green `#1B4332`) that overrides the global `--primary` — this is intentional for a distinct customer-facing look.
- **Locale**: KHR uses `en-US` formatting (comma-separated thousands). No `Intl.NumberFormat` for KHR locale — this is deliberate for the Cambodian market where USD-based formatting is standard.
- **No `src/stores/` or `src/types/` directories exist**. Do not expect them.
- **`router-link` to `/forgot-password`** in LoginView and `/billing` in AppSidebar have no corresponding routes yet.
- Image uploads use `URL.createObjectURL` (blob URLs) only — no backend upload endpoint wired.
- QR batch generation is capped at 50 tables (`safeTo` limit in `QrGeneratorView.vue:356`).
- `.agents/` directory was empty before this file was created — no prior conventions documented.
