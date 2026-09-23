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
import AdminDashboardView from '@/views/AdminDashboardView.vue'
import UpgradePlanView from '@/views/UpgradePlanView.vue'
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { toast } from 'vue-sonner'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // ─── Public marketing landing page (no auth required) ─────────────────────
    {
      path: '/',
      name: 'landing',
      component: LandingView,
    },

    // ─── Authenticated dashboard & admin routes (shares DashboardLayout) ─────
    {
      path: '/dashboard',
      component: DashboardLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          component: Dashboard,
          meta: { requiresAuth: true, requiresRole: 'USER', breadcrumb: ['Platform', 'Dashboard'] },
        },
        {
          path: '/menu',
          component: Menu,
          meta: { requiresAuth: true, requiresRole: 'USER', breadcrumb: ['Platform', 'Menu'] },
        },
        {
          path: '/invoice',
          component: Invoice,
          meta: { requiresAuth: true, requiresRole: 'USER', requiresInvoicing: true, breadcrumb: ['Platform', 'Invoice'] },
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
          meta: { requiresAuth: true, requiresRole: 'USER', breadcrumb: ['Platform', 'QR Codes'] },
        },
        {
          path: '/menu-design',
          component: MenuDesignView,
          meta: { requiresAuth: true, requiresRole: 'USER', breadcrumb: ['Platform', 'Menu Design'] },
        },
        {
          path: '/billing',
          alias: '/settings/upgrade',
          name: 'billing',
          component: UpgradePlanView,
          meta: { requiresAuth: true, requiresRole: 'USER', breadcrumb: ['Platform', 'Upgrade Plan'] },
        },
        {
          path: '/billing/pay/:requestId',
          alias: ['/upgrade/pay/:requestId'],
          name: 'billing-pay',
          component: () => import('@/views/PayUpgradeView.vue'),
          meta: { requiresAuth: true, requiresRole: 'USER', breadcrumb: ['Platform', 'Upgrade Plan', 'Checkout'] },
        },
        {
          path: '/admin',
          name: 'admin-dashboard',
          component: AdminDashboardView,
          meta: { requiresAuth: true, requiresAdmin: true, breadcrumb: ['Admin', 'Super-Admin'] },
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

  // ── Step 2: enforce requiresAdmin ────────────────────────────────────────────
  if (to.meta.requiresAdmin && auth.user?.role !== 'ADMIN') {
    return { path: '/dashboard' }
  }

  // ── Step 2b: enforce requiresRole (e.g. USER-only tenant routes) ─────────────
  if (to.meta.requiresRole === 'USER' && auth.user?.role === 'ADMIN') {
    return { path: '/admin' }
  }

  // ── Step 2c: enforce requiresInvoicing ──────────────────────────────────────
  if (to.meta.requiresInvoicing && auth.user?.plan && auth.user.plan.hasInvoicing === false) {
    toast.error('Invoicing requires the Grow plan or higher.')
    return { path: '/billing' }
  }

  // ── Step 3: enforce guestOnly ────────────────────────────────────────────────
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return auth.user?.role === 'ADMIN' ? { path: '/admin' } : { path: '/dashboard' }
  }

  // ── Step 4: default — allow navigation ───────────────────────────────────────
})

export default router