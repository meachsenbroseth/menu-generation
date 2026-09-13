import CustomerMenuLayout from '@/layouts/CustomerMenuLayout.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import AccountView from '@/views/AccountView.vue'
import CustomerMenu from '@/views/CustomerMenu.vue'
import Dashboard from '@/views/dashboard.vue'
import Invoice from '@/views/invoice.vue'
import LandingView from '@/views/LandingView.vue'
import LoginView from '@/views/LoginView.vue'
import Menu from '@/views/menu.vue'
import MenuDesignView from '@/views/MenuDesignView.vue'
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
    // ─── Public marketing landing page (no auth required) ─────────────────────
    {
      path: '/',
      name: 'landing',
      component: LandingView,
    },

    // ─── Authenticated dashboard routes ───────────────────────────────────────
    {
      path: '/dashboard',
      component: DashboardLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          component: Dashboard,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'Dashboard'] },
        },
        {
          path: '/menu',
          component: Menu,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'Menu'] },
        },
        {
          path: '/invoice',
          component: Invoice,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'Invoice'] },
        },
        {
          path: '/account',
          component: AccountView,
          meta: { requiresAuth: true, breadcrumb: ['Account'] },
        },
        {
          path: '/settings',
          component: SettingsView,
          meta: { requiresAuth: true, breadcrumb: ['Setting'] },
        },
        {
          path: '/qr-codes',
          component: QrGeneratorView,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'QR Codes'] },
        },
        {
          path: '/menu-design',
          component: MenuDesignView,
          meta: { requiresAuth: true, breadcrumb: ['Platform', 'Menu Design'] },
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

  // Always allow public routes without authentication requirements
  if (to.path === '/' || (!to.meta.requiresAuth && !to.meta.guestOnly)) {
    return
  }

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