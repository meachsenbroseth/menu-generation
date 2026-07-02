import DashboardLayout from "@/layouts/DashboardLayout.vue";
import Dashboard from "@/views/dashboard.vue";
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
                    component: Dashboard
                },
                {
                    path: 'menu',
                    component: Menu
                }
            ]
        }
    ]
})

export default router;