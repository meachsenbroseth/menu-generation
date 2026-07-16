import CustomerMenuLayout from "@/layouts/CustomerMenuLayout.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import AccountView from "@/views/AccountView.vue";
import CustomerMenu from "@/views/CustomerMenu.vue";
import Dashboard from "@/views/dashboard.vue";
import Invoice from "@/views/invoice.vue";
import LoginView from "@/views/LoginView.vue";
import Menu from "@/views/menu.vue";
import QrGeneratorView from "@/views/QrGeneratorView.vue";
import RegisterView from "@/views/RegisterView.vue";
import SettingsView from "@/views/SettingsView.vue";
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
                    path: 'account',
                    component: AccountView,
                    meta: { breadcrumb: ['Account'] },
                },
                {
                    path: 'settings',
                    component: SettingsView,
                    meta: { breadcrumb: ['Setting'] },
                },
                {
                    path: '/qr-codes',
                    component: QrGeneratorView,
                    meta: { breadcrumb: ['Platform', 'QR Codes'] },
                }
            ]
        },
        {
            path: '/m/:restaurantSlug',
            component: CustomerMenuLayout,
            children: [
                { path: '', component: () => CustomerMenu }
            ]
        },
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
    ]
})

export default router;