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
import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { toast } from 'vue-sonner'
import { nextTick } from 'vue'
import { trackPageView } from '@/lib/analytics'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // ─── Public marketing landing page (no auth required) ─────────────────────
    {
      path: '/',
      name: 'landing',
      component: LandingView,
      meta: { trackAnalytics: true },
    },

    // ─── Authenticated dashboard & admin routes (shares DashboardLayout) ─────
    {
      path: '/dashboard',
      component: DashboardLayout,
      meta: { requiresAuth: true, robots: 'noindex, nofollow', trackAnalytics: false },
      children: [
        {
          path: '',
          component: Dashboard,
          meta: { requiresAuth: true, requiresRole: 'USER', robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Platform', 'Dashboard'] },
        },
        {
          path: '/menu',
          component: Menu,
          meta: { requiresAuth: true, requiresRole: 'USER', robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Platform', 'Menu'] },
        },
        {
          path: '/invoice',
          component: Invoice,
          meta: { requiresAuth: true, requiresRole: 'USER', requiresInvoicing: true, robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Platform', 'Invoice'] },
        },
        {
          path: '/account',
          component: AccountView,
          meta: { requiresAuth: true, robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Account'] },
        },
        {
          path: '/settings',
          component: SettingsView,
          meta: { requiresAuth: true, robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Setting'] },
        },
        {
          path: '/qr-codes',
          component: QrGeneratorView,
          meta: { requiresAuth: true, requiresRole: 'USER', robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Platform', 'QR Codes'] },
        },
        {
          path: '/menu-design',
          component: MenuDesignView,
          meta: { requiresAuth: true, requiresRole: 'USER', robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Platform', 'Menu Design'] },
        },
        {
          path: '/billing',
          alias: '/settings/upgrade',
          name: 'billing',
          component: UpgradePlanView,
          meta: { requiresAuth: true, requiresRole: 'USER', robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Platform', 'Upgrade Plan'] },
        },
        {
          path: '/billing/pay/:requestId',
          alias: ['/upgrade/pay/:requestId'],
          name: 'billing-pay',
          component: () => import('@/views/PayUpgradeView.vue'),
          meta: { requiresAuth: true, requiresRole: 'USER', robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Platform', 'Upgrade Plan', 'Checkout'] },
        },
        {
          path: '/admin',
          name: 'admin-dashboard',
          component: AdminDashboardView,
          meta: { requiresAuth: true, requiresAdmin: true, robots: 'noindex, nofollow', trackAnalytics: false, breadcrumb: ['Admin', 'Super-Admin'] },
        },
      ],
    },

    // ─── Public customer-facing menu (no auth required) ───────────────────────
    {
      path: '/m/:restaurantSlug',
      component: CustomerMenuLayout,
      meta: { trackAnalytics: true },
      children: [{ path: '', component: () => CustomerMenu, meta: { trackAnalytics: true } }],
    },

    // ─── Guest-only routes ────────────────────────────────────────────────────
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guestOnly: true, robots: 'noindex, nofollow', trackAnalytics: false },
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView,
      meta: { guestOnly: true, robots: 'noindex, nofollow', trackAnalytics: false },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: ForgotPasswordView,
      meta: { guestOnly: true, robots: 'noindex, nofollow', trackAnalytics: false },
    },
    {
      path: '/reset-password/:token',
      name: 'reset-password',
      component: ResetPasswordView,
      meta: { guestOnly: true, robots: 'noindex, nofollow', trackAnalytics: false },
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

// ─── Robots Meta Guard (noindex, nofollow for dashboard/admin/billing/auth) ────
router.afterEach((to) => {
  const robotsMeta = (to.matched.slice().reverse().find((r) => r.meta?.robots)?.meta?.robots ||
    to.meta?.robots) as string | undefined

  let tag = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
  if (robotsMeta) {
    if (!tag) {
      tag = document.createElement('meta')
      tag.setAttribute('name', 'robots')
      document.head.appendChild(tag)
    }
    tag.setAttribute('content', robotsMeta)
  } else if (tag) {
    tag.setAttribute('content', 'index, follow')
  }
})

// ─── Google Analytics 4 Guard (public-facing routes only: / and /m/:slug) ────
let lastTrackedPath: string | null = null

function trackRoutePageView(to: RouteLocationNormalized) {
  // Exclude if route or any parent explicitly excludes analytics, or requires auth
  const isExcluded =
    to.matched.some((record) => record.meta?.trackAnalytics === false || record.meta?.requiresAuth) ||
    to.meta?.trackAnalytics === false ||
    Boolean(to.meta?.requiresAuth)

  // Only track public-facing routes: landing page '/' or customer menu '/m/:slug'
  const isPublicTarget =
    to.path === '/' ||
    to.path.startsWith('/m/') ||
    to.meta?.trackAnalytics === true

  if (isExcluded || !isPublicTarget) {
    lastTrackedPath = null
    return
  }

  if (lastTrackedPath === to.fullPath) {
    return
  }
  lastTrackedPath = to.fullPath

  nextTick(() => {
    trackPageView({
      page_title: typeof document !== 'undefined' ? document.title : ((to.name as string) || to.path),
      page_path: to.fullPath,
      page_location: typeof window !== 'undefined' ? window.location.href : undefined,
    })
  })
}

router.isReady().then(() => {
  trackRoutePageView(router.currentRoute.value)
})

router.afterEach((to) => {
  trackRoutePageView(to)
})

export default router