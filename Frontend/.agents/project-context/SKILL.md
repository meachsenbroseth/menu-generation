---
name: project-context
description: Load this skill when the task involves making code changes in this repo — triggered by reading or editing any file under src/ or when the user says "fix", "add", "implement", "edit", "change", "create", or mentions a route/feature by name (e.g. "menu", "invoice", "QR", "account", "login").
---

# Project context for MenuGen Pro

## Read first
- `/CONTEXT.md` — complete project overview, tech stack, folder structure, conventions, features, and constraints.

## Hard rules for this project
1. **No Pinia stores exist yet.** Do not import from `@/stores/` or expect state management beyond local `ref`/`reactive`. If state needs to be shared, either use `@vueuse/core` (available) or create a composable.
2. **No shared types file.** `MenuItem` shape differs across `menu.vue`, `CustomerMenu.vue`, and `useInvoiceBuilder.ts`. If you introduce shared types, update all consumers.
3. **`CustomerMenu.vue` uses a scoped `--primary` color (`#1B4332`)** that overrides the global CSS variable — this is intentional. Do not remove it or change it to match the admin theme.
4. **KHR uses `en-US` locale formatting** (comma-separated). The `Intl.NumberFormat` Khmer locale is not used — maintain `toLocaleString('en-US')` for consistency.
5. **VAT is hardcoded at 10%** in `useInvoiceBuilder.ts`. Do not guess or change this rate. Rounding adjusts the total to the nearest 100 KHR.
6. **Route `/forgot-password` and `/billing` do not exist** — only `router-link` references to them exist. Create them only if explicitly asked.
7. **No `src/stores/` or `src/types/` directories exist.** Create them only if the task requires them, and update all affected files.
8. **API calls are stubs** with 700ms fake delays and TODO comments referencing Laravel endpoint patterns. Wire real API calls only when explicitly asked.

## Workflow expectations
Ask whether the user wants a copy-paste agent prompt or direct code edits when the task is ambiguous.

## When you finish a task
Update the "Open items / TODO" bullet list in `/CONTEXT.md` — add new items you discovered and mark items you completed with `[x]`.
