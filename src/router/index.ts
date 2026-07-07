import CustomerMenuLayout from "@/layouts/CustomerMenuLayout.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import AccountView from "@/views/AccountView.vue";
import Dashboard from "@/views/dashboard.vue";
import Invoice from "@/views/invoice.vue";
import Menu from "@/views/menu.vue";
import { createRouter, createWebHistory } from "vue-router";

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            component: DashboardLayout,
            children: [
                {
                    path: 'dashboard',
                    component: Dashboard,
                    meta: { breadcrumb: ['Platform', 'Dashboard'] },
                },
                {
                    path: 'menu',
                    component: Menu,
                    meta: { breadcrumb: ['Platform', 'Menu'] },
                },
                {
                    path: 'invoice',
                    component: Invoice,
                    meta: { breadcrumb: ['Platform', 'Invoice'] },
                },
                {
                    path:'account',
                    component: AccountView,
                    meta: { breadcrumb: ['Settings', 'Account'] },
                }
            ]
        },
        {
            path: '/m/:restaurantSlug',
            component: CustomerMenuLayout,
            children: [
                { path: '', component: () => import('@/views/CustomerMenu.vue') }
            ]
        }
    ]
})

export default router;