import CustomerMenuLayout from '@/layouts/CustomerMenuLayout.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import AccountView from '@/views/AccountView.vue'
import CustomerMenu from '@/views/CustomerMenu.vue'
import Dashboard from '@/views/dashboard.vue'
import Invoice from '@/views/invoice.vue'
import LoginView from '@/views/LoginView.vue'
import Menu from '@/views/menu.vue'
import QrGeneratorView from '@/views/QrGeneratorView.vue'
import RegisterView from '@/views/RegisterView.vue'
import SettingsView from '@/views/SettingsView.vue'
import ForgotPasswordView from '@/views/ForgotPasswordView.vue'
import ResetPasswordView from '@/views/ResetPasswordView.vue'
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // ─── Authenticated dashboard routes ───────────────────────────────────────
    {
      path: '/',
      component: DashboardLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: 'dashboard',
          component: Dashboard,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'Dashboard'] },
        },
        {
          path: 'menu',
          component: Menu,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'Menu'] },
        },
        {
          path: 'invoice',
          component: Invoice,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'Invoice'] },
        },
        {
          path: 'account',
          component: AccountView,
          meta: { requiresAuth: true, breadcrumb: ['Account'] },
        },
        {
          path: 'settings',
          component: SettingsView,
          meta: { requiresAuth: true, breadcrumb: ['Setting'] },
        },
        {
          path: '/qr-codes',
          component: QrGeneratorView,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'QR Codes'] },
        },
      ],
    },

    // ─── Public customer-facing menu (no auth required) ───────────────────────
    {
      path: '/m/:restaurantSlug',
      component: CustomerMenuLayout,
      children: [{ path: '', component: () => CustomerMenu }],
    },

    // ─── Guest-only routes ────────────────────────────────────────────────────
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guestOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView,
      meta: { guestOnly: true },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: ForgotPasswordView,
      meta: { guestOnly: true },
    },
    {
      path: '/reset-password/:token',
      name: 'reset-password',
      component: ResetPasswordView,
      meta: { guestOnly: true },
    },
  ],
})

// ─── Navigation Guard ─────────────────────────────────────────────────────────
//
// `hydrated` is a module-level flag so it survives across navigations but resets
// on a full page reload. It is intentionally separate from the store's internal
// `_fetchedOnce` so that even if the store is reset (e.g. after logout), we still
// only call fetchMe() once per page lifecycle — the 401 handler in api/client.ts
// is responsible for refreshing the session mid-session, not this guard.
let hydrated = false

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  // ── Step 1: hydrate session exactly once per page load ──────────────────────
  if (!hydrated) {
    hydrated = true
    // fetchMe silently swallows 401 — logged-out users simply get user = null.
    // We do NOT let a failed fetchMe propagate; that would break guest routes.
    await auth.fetchMe()
  }

  // ── Step 2: enforce requiresAuth ─────────────────────────────────────────────
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    // Preserve the intended destination so LoginView can redirect back after login
    return {
      name: 'login',
      query: to.fullPath !== '/' ? { redirect: to.fullPath } : undefined,
    }
  }

  // ── Step 3: enforce guestOnly ────────────────────────────────────────────────
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { path: '/dashboard' }
  }

  // ── Step 4: default — allow navigation ───────────────────────────────────────
  // Returning undefined (implicit) is equivalent to next()
})

export default router