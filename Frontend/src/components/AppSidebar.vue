<template>
  <SidebarProvider>
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" as-child>
              <router-link :to="authStore.user?.role === 'ADMIN' ? '/admin' : '/dashboard'">
                <div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Store class="size-4" />
                </div>
                <div class="grid flex-1 text-left text-sm leading-tight">
                  <span class="truncate font-semibold">MenuGen Pro</span>
                  <span class="truncate text-xs">Restaurant SaaS</span>
                </div>
              </router-link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <!-- Platform section, visible ONLY to users with role === 'USER' -->
        <SidebarGroup v-if="authStore.user?.role === 'USER'">
          <SidebarGroupLabel>Platform</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem v-for="item in navItems" :key="item.url">
                <SidebarMenuButton as-child :is-active="isActive(item.url)">
                  <router-link :to="item.url">
                    <component :is="item.icon" />
                    <span>{{ item.title }}</span>
                  </router-link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <!-- Super-Admin section, visible ONLY to users with role === 'ADMIN' -->
        <SidebarGroup v-if="authStore.user?.role === 'ADMIN'">
          <SidebarGroupLabel>Administration</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton as-child :is-active="isActive('/admin')">
                  <router-link to="/admin">
                    <ShieldCheck class="size-4 text-primary" />
                    <span class="font-medium">Super-Admin</span>
                  </router-link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem v-if="authStore.user">
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <SidebarMenuButton
                  size="lg"
                  class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar class="size-8 rounded-lg">
                    <AvatarImage src="" :alt="authStore.user.name" />
                    <AvatarFallback class="rounded-lg">{{ userInitials }}</AvatarFallback>
                  </Avatar>
                  <div class="grid flex-1 text-left text-sm leading-tight">
                    <span class="truncate font-semibold">{{ authStore.user.name }}</span>
                    <span class="truncate text-xs text-muted-foreground">{{ authStore.user.email }}</span>
                  </div>
                  <ChevronsUpDown class="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                class="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                side="top"
                align="end"
                :side-offset="4"
              >
                <DropdownMenuLabel class="p-0 font-normal">
                  <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar class="size-8 rounded-lg">
                      <AvatarImage src="" :alt="authStore.user.name" />
                      <AvatarFallback class="rounded-lg">{{ userInitials }}</AvatarFallback>
                    </Avatar>
                    <div class="grid flex-1 text-left text-sm leading-tight">
                      <div class="flex items-center gap-1.5">
                        <span class="truncate font-semibold">{{ authStore.user.name }}</span>
                        <span
                          v-if="authStore.user.role === 'ADMIN'"
                          class="rounded bg-primary/10 px-1 py-0.2 text-[10px] font-bold text-primary"
                        >
                          ADMIN
                        </span>
                      </div>
                      <span class="truncate text-xs text-muted-foreground">{{ authStore.user.email }}</span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem v-if="authStore.user.role === 'ADMIN'" as-child>
                    <router-link to="/admin">
                      <ShieldCheck class="mr-2 size-4 text-primary" />
                      Super-Admin
                    </router-link>
                  </DropdownMenuItem>
                  <DropdownMenuItem v-if="authStore.user.role === 'USER'" as-child>
                    <router-link to="/billing">
                      <Sparkles class="mr-2 size-4 text-primary" />
                      Upgrade Plan
                    </router-link>
                  </DropdownMenuItem>
                  <DropdownMenuItem as-child>
                    <router-link to="/account">
                      <BadgeCheck class="mr-2 size-4" />
                      Account
                    </router-link>
                  </DropdownMenuItem>
                  <DropdownMenuItem as-child>
                    <router-link to="/settings">
                      <SettingsIcon class="mr-2 size-4" />
                      Settings
                    </router-link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem @click="handleLogout">
                  <LogOut class="mr-2 size-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>

    <SidebarInset>
      <header class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
        <div class="flex items-center gap-2 px-4">
          <SidebarTrigger class="-ml-1" />
          <Separator orientation="vertical" class="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <template v-for="(crumb, index) in breadcrumbs" :key="crumb.label">
                <BreadcrumbItem>
                  <BreadcrumbLink v-if="crumb.to && index !== breadcrumbs.length - 1" as-child>
                    <router-link :to="crumb.to">{{ crumb.label }}</router-link>
                  </BreadcrumbLink>
                  <BreadcrumbPage v-else>{{ crumb.label }}</BreadcrumbPage>
                </BreadcrumbItem>
                <BreadcrumbSeparator v-if="index !== breadcrumbs.length - 1" />
              </template>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <div class="flex flex-1 flex-col gap-4 p-4 pt-0">
        <router-view />
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  LayoutDashboard,
  UtensilsCrossed,
  Store,
  ReceiptText,
  ChevronsUpDown,
  BadgeCheck,
  LogOut,
  QrCodeIcon,
  SettingsIcon,
  LayoutTemplate,
  ShieldCheck,
  Sparkles,
} from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const allNavItems = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Menu', url: '/menu', icon: UtensilsCrossed },
  { title: 'Invoice', url: '/invoice', icon: ReceiptText, requiresInvoicing: true },
  { title: 'Generate QRCode', url: '/qr-codes', icon: QrCodeIcon },
  { title: 'Menu Design', url: '/menu-design', icon: LayoutTemplate },
]

const navItems = computed(() => {
  return allNavItems.filter((item) => {
    if (item.requiresInvoicing && authStore.user?.plan?.hasInvoicing === false) {
      return false
    }
    return true
  })
})

const isActive = (url: string) => computed(() => route.path === url).value

// --- Breadcrumbs: driven by route.meta, falls back to the nav items above ---
interface Crumb { label: string; to: string | null }

const breadcrumbs = computed<Crumb[]>(() => {
  const metaCrumbs = route.meta?.breadcrumb as string[] | undefined

  if (metaCrumbs?.length) {
    return metaCrumbs.map((label, index) => {
      let to: string | null = null
      if (index < metaCrumbs.length - 1) {
        if (label === 'Platform') to = '/dashboard'
        else if (label === 'Upgrade Plan') to = '/billing'
        else if (label === 'Menu') to = '/menu'
        else if (label === 'Invoice') to = '/invoice'
        else if (label === 'Admin') to = '/admin'
      }
      return { label, to }
    })
  }

  if (authStore.user?.role === 'ADMIN') {
    return [
      { label: 'Admin', to: null },
      { label: route.name?.toString() ?? 'Super-Admin', to: null },
    ]
  }

  // Fallback: derive from the matching sidebar nav item
  const matched = allNavItems.find((item) => item.url === route.path)
  return [
    { label: 'Platform', to: null },
    { label: matched?.title ?? route.name?.toString() ?? 'Page', to: null },
  ]
})

const userInitials = computed(() => {
  if (!authStore.user?.name) return ''
  return authStore.user.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>