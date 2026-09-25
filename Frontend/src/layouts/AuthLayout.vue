<!-- layouts/AuthLayout.vue -->
<template>
  <div class="relative flex min-h-screen">
    <div class="absolute top-4 right-4 z-10">
      <LanguageSwitcher variant="compact" />
    </div>

    <!-- Left: form -->
    <div class="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-16">
      <div class="mx-auto flex w-full max-w-sm flex-col gap-8">
        <router-link to="/" class="flex items-center gap-2">
          <div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Store class="size-4" />
          </div>
          <div class="grid text-left text-sm leading-tight">
            <span class="truncate font-semibold">MenuGen Pro</span>
            <span class="truncate text-xs text-muted-foreground">Restaurant SaaS</span>
          </div>
        </router-link>

        <slot />
      </div>
    </div>

    <!-- Right: brand panel -->
    <div class="hidden w-1/2 flex-col items-center justify-center bg-sidebar-primary p-12 lg:flex">
      <div class="flex max-w-md flex-col gap-4 text-sidebar-primary-foreground">
        <UtensilsCrossed class="size-10 opacity-80" />
        <h2 class="text-2xl font-semibold">Run your menu, invoices, and QR ordering from one place.</h2>
        <p class="text-sm text-sidebar-primary-foreground/80">
          Built for Cambodian restaurants — bilingual menus, KHQR payments, and table-side QR ordering, all in one dashboard.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Store, UtensilsCrossed } from '@lucide/vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
</script>