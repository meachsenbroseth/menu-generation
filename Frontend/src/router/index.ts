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
// Auth state is hydrated upfront in main.ts before router.isReady() and app mount.
router.beforeEach((to) => {
  const auth = useAuthStore()

  // ── Step 1: enforce requiresAuth ─────────────────────────────────────────────
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    // Preserve the intended destination so LoginView can redirect back after login
    return {
      name: 'login',
      query: to.fullPath !== '/' ? { redirect: to.fullPath } : undefined,
    }
  }

  // ── Step 2: enforce guestOnly ────────────────────────────────────────────────
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { path: '/dashboard' }
  }

  // ── Step 3: default — allow navigation ───────────────────────────────────────
  // Returning undefined (implicit) is equivalent to next()
})

export default router