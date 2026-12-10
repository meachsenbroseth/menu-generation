<!-- views/CustomerMenu.vue -->
<template>
  <div class="customer-menu min-h-screen bg-gradient-to-b from-muted/30 via-background to-background pb-20">
    <!-- ─── Loading State ────────────────────────────────────────────────── -->
    <div v-if="isLoading" class="mx-auto max-w-xl px-4 py-8 space-y-6">
      <div class="flex items-center gap-3">
        <div class="size-12 rounded-2xl bg-muted animate-pulse shrink-0" />
        <div class="space-y-2 flex-1">
          <div class="h-5 w-40 bg-muted animate-pulse rounded-lg" />
          <div class="h-3 w-56 bg-muted animate-pulse rounded-lg" />
        </div>
      </div>
      <div class="flex gap-2">
        <div v-for="n in 4" :key="n" class="h-8 w-20 bg-muted animate-pulse rounded-full" />
      </div>
      <div class="grid grid-cols-2 gap-4 pt-4">
        <div v-for="n in 4" :key="n" class="rounded-2xl border bg-card overflow-hidden space-y-3">
          <div class="aspect-square w-full bg-muted animate-pulse" />
          <div class="p-3 space-y-2">
            <div class="h-4 w-3/4 bg-muted animate-pulse rounded-lg" />
            <div class="h-3 w-full bg-muted animate-pulse rounded-lg" />
          </div>
        </div>
      </div>
    </div>

    <!-- ─── Not Found State ──────────────────────────────────────────────── -->
    <div
      v-else-if="isNotFound"
      class="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center"
    >
      <div class="rounded-3xl bg-gradient-to-br from-muted to-muted/50 p-6 shadow-inner">
        <Store class="size-10 text-muted-foreground/60" />
      </div>
      <div class="space-y-1.5">
        <h1 class="text-xl font-bold tracking-tight text-foreground">Restaurant Not Found</h1>
        <p class="max-w-sm text-sm text-muted-foreground leading-relaxed">
          We couldn't find any menu for "<span class="font-medium text-foreground">{{ slug }}</span>".
          Please check the URL and try again.
        </p>
      </div>
    </div>

    <!-- ─── Main Content ─────────────────────────────────────────────────── -->
    <template v-else>
      <!-- Sticky Header with Underline Category Tabs -->
      <header class="sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur-xl shadow-[0_1px_12px_rgba(0,0,0,0.04)]">
        <div class="mx-auto max-w-xl px-4 py-3 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div
              v-if="restaurant.logoUrl"
              class="size-11 overflow-hidden rounded-2xl border border-border/60 bg-muted shadow-sm ring-2 ring-primary/10 shrink-0"
            >
              <img
                :src="restaurant.logoUrl"
                :alt="restaurant.name ? `${restaurant.name} logo` : 'Restaurant logo'"
                width="44"
                height="44"
                class="size-full object-cover"
              />
            </div>
            <div
              v-else
              class="size-11 flex items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shrink-0 shadow-sm ring-2 ring-primary/20"
            >
              <Store class="size-5" />
            </div>
            <div class="min-w-0">
              <h1 class="text-base sm:text-lg font-bold tracking-tight text-foreground truncate">
                {{ restaurant.name }}
              </h1>
              <p v-if="restaurant.address" class="text-xs text-muted-foreground truncate">
                {{ restaurant.address }}
              </p>
              <p v-else-if="parsedPhoneNumbers.length > 0" class="text-xs text-muted-foreground truncate">
                <a
                  :href="'tel:' + parsedPhoneNumbers[0].clean"
                  class="hover:text-primary transition-colors hover:underline"
                >
                  {{ parsedPhoneNumbers[0].display }}
                </a>
              </p>
              <p v-else-if="restaurant.phone" class="text-xs text-muted-foreground truncate">
                {{ restaurant.phone }}
              </p>
            </div>
          </div>

          <!-- Static Table Context Indicator & Language Switcher -->
          <div class="shrink-0 flex items-center gap-2">
            <LanguageSwitcher variant="compact" class="h-8 text-xs" />
            <div
              v-if="tableNumber"
              class="flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm"
            >
              <span class="size-1.5 rounded-full bg-primary animate-pulse" />
              Table {{ tableNumber }}
            </div>
          </div>
        </div>

        <!-- Sticky Horizontal Category Tabs (Underline active tab style) -->
        <div class="mx-auto max-w-xl px-4">
          <nav class="flex gap-5 overflow-x-auto no-scrollbar border-t border-border/40 pt-2">
            <button
              v-for="cat in categoryTabs"
              :key="cat.id"
              class="shrink-0 pb-2.5 px-0.5 text-sm font-medium transition-all duration-200 relative whitespace-nowrap"
              :class="activeCategory === cat.id
                ? 'text-primary font-semibold'
                : 'text-muted-foreground hover:text-foreground'"
              @click="selectCategory(cat)"
            >
              {{ cat.name }}
              <!-- Underline indicator for active category -->
              <span
                v-if="activeCategory === cat.id"
                class="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-primary/60 rounded-full"
              />
            </button>
          </nav>
        </div>

        <!-- Tag Filter Chips (only rendered when the menu uses tags) -->
        <div v-if="tagTabs.length > 0" class="mx-auto max-w-xl px-4">
          <div class="flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-border/30 pb-2 pt-2">
            <span class="shrink-0 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {{ $t('menu.tags') }}
            </span>
            <button
              type="button"
              class="shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide transition-colors"
              :class="
                activeTag === 'all'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              "
              @click="activeTag = 'all'"
            >
              {{ $t('menu.allTags') }}
            </button>
            <button
              v-for="tag in tagTabs"
              :key="tag.id"
              type="button"
              class="shrink-0 rounded-full transition-all"
              :class="
                activeTag === tag.id
                  ? 'ring-2 ring-primary ring-offset-1 ring-offset-background'
                  : 'opacity-80 hover:opacity-100'
              "
              @click="activeTag = activeTag === tag.id ? 'all' : tag.id"
            >
              <TagBadge :tag="tag" />
            </button>
          </div>
        </div>
      </header>

      <!-- Hero Banner Slider (Rendered AFTER the sticky header, scrolls normally below it) -->
      <div
        v-if="banners.length > 0"
        class="relative mx-auto w-full max-w-xl px-4 pt-4"
        @mouseenter="stopSlideTimer"
        @mouseleave="startSlideTimer"
      >
        <div class="relative aspect-[21/9] sm:aspect-[24/9] w-full overflow-hidden rounded-3xl bg-black shadow-lg shadow-black/10">
          <transition-group
            enter-active-class="transition-opacity duration-700 ease-in-out"
            enter-from-class="opacity-0 scale-[1.02]"
            enter-to-class="opacity-100 scale-100"
            leave-active-class="transition-opacity duration-700 ease-in-out absolute inset-0"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
          >
            <div
              v-for="(banner, idx) in banners"
              v-show="currentSlide === idx"
              :key="banner.id"
              class="size-full"
            >
              <img
                :src="banner.imageUrl"
                :alt="banner.title || (restaurant.name ? `${restaurant.name} banner` : 'Restaurant banner slide')"
                loading="eager"
                fetchpriority="high"
                decoding="async"
                width="600"
                height="240"
                class="size-full object-cover"
              />
              <div
                v-if="banner.title || banner.subtitle"
                class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-end p-5 sm:p-7"
              >
                <p v-if="banner.title" class="text-base sm:text-xl font-bold text-white tracking-tight drop-shadow">
                  {{ banner.title }}
                </p>
                <p v-if="banner.subtitle" class="text-xs sm:text-sm text-white/90 font-medium line-clamp-2 mt-0.5">
                  {{ banner.subtitle }}
                </p>
              </div>
            </div>
          </transition-group>

          <!-- Slide Dots -->
          <div
            v-if="banners.length > 1"
            class="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10"
          >
            <button
              v-for="(_, idx) in banners"
              :key="idx"
              class="h-1.5 rounded-full transition-all duration-300"
              :class="currentSlide === idx ? 'w-6 bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]' : 'w-1.5 bg-white/40 hover:bg-white/70'"
              @click="currentSlide = idx"
            />
          </div>
        </div>
      </div>

      <!-- Menu Content -->
      <main class="mx-auto max-w-xl px-4 py-6 space-y-8">
        <!-- Empty State -->
        <div
          v-if="displayedCategories.length === 0"
          class="flex flex-col items-center justify-center gap-3 py-20 text-center"
        >
          <div class="rounded-3xl bg-muted/60 p-5">
            <Utensils class="size-10 text-muted-foreground/40" />
          </div>
          <div class="space-y-1">
            <p class="text-sm font-semibold text-foreground">No items available</p>
            <p class="text-xs text-muted-foreground">There are no items in this category yet.</p>
          </div>
        </div>

        <!-- Category Sections -->
        <section
          v-for="catGroup in displayedCategories"
          :key="catGroup.id"
          class="space-y-4"
        >
          <!-- Category Title (Text only - no icons) -->
          <div class="flex items-center gap-3 pt-1">
            <span class="h-6 w-1.5 rounded-full bg-gradient-to-b from-primary to-primary/30 shrink-0" />
            <h2 class="text-base sm:text-lg font-bold tracking-tight text-foreground">
              {{ catGroup.name }}
            </h2>
          </div>

          <!-- Responsive Vertical Cards Grid (2 cols on mobile/tablet, 3 cols on desktop) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
            <article
              v-for="item in catGroup.items"
              :key="item.id"
              v-memo="[item.id, item.name, item.priceKhr, item.priceUsd, item.image, item.description, item.inStock, item.tags, locale]"
              class="group relative rounded-3xl border border-border/60 bg-card overflow-hidden shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.01] hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/10 flex flex-col justify-between cursor-pointer"
              :class="{ 'opacity-80': !item.inStock }"
              role="button"
              tabindex="0"
              @click="openDetail(item)"
              @keydown.enter.prevent="openDetail(item)"
              @keydown.space.prevent="openDetail(item)"
            >
              <!-- Top: Full-Width Square Image (rounded top corners matching card) -->
              <div class="aspect-[4/3] lg:aspect-[5/4] w-full overflow-hidden bg-muted/60 relative">
                <div class="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
                  <span
                    v-if="item.inStock"
                    class="rounded-full bg-[#0A400C] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-md"
                  >
                    {{ $t('menu.inStock') }}
                  </span>
                  <span
                    v-else
                    class="rounded-full bg-red-700/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-md"
                  >
                    {{ $t('menu.soldOut') }}
                  </span>
                </div>
                <img
                  v-if="item.image"
                  :src="item.image"
                  :alt="item.name"
                  loading="lazy"
                  decoding="async"
                  width="300"
                  height="225"
                  class="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                  :class="{ 'grayscale': !item.inStock }"
                />
                <div v-else class="flex size-full items-center justify-center bg-gradient-to-br from-muted/80 to-muted/40 text-muted-foreground/35" :class="{ 'opacity-60': !item.inStock }">
                  <Utensils class="size-8" />
                </div>
                <!-- Subtle image gradient for depth -->
                <div class="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/15 to-transparent pointer-events-none" />
              </div>

              <!-- Padded Content Block Below Image -->
              <div class="p-5 flex flex-col gap-3 flex-1 justify-between">
                <div>
                  <!-- Bilingual Stacked Name -->
                  <div class="leading-tight">
                    <h3 class="font-bold text-sm sm:text-base text-foreground line-clamp-1 group-hover:text-primary transition-colors duration-200">
                      {{ parseBilingualName(item.name).primary }}
                    </h3>
                    <p
                      v-if="parseBilingualName(item.name).secondary"
                      class="text-xs sm:text-sm text-foreground/70 font-medium line-clamp-1 mt-0.5"
                    >
                      {{ parseBilingualName(item.name).secondary }}
                    </p>
                  </div>

                  <!-- Description truncated to 2 lines -->
                  <p
                    v-if="item.description"
                    class="text-xs text-muted-foreground line-clamp-2 mt-1.5 leading-snug"
                  >
                    {{ item.description }}
                  </p>

                  <!-- Tag Badges -->
                  <div v-if="getItemTags(item).length > 0" class="flex flex-wrap gap-1 mt-2">
                    <TagBadge v-for="tag in getItemTags(item)" :key="tag.id" :tag="tag" />
                  </div>
                </div>

                <!-- Price Block: Horizontal row (USD bold on left, KHR muted on right) -->
                <div class="flex items-center justify-between gap-2 pt-3 border-t border-border/40 mt-2">
                  <span class="rounded-lg bg-primary/10 px-2 py-0.5 text-sm sm:text-base font-bold text-primary">
                    ${{ formatUsd(item.priceUsd) }}
                  </span>
                  <span class="text-[11px] sm:text-xs text-muted-foreground font-medium whitespace-nowrap">
                    {{ formatKhr(item.priceKhr) }} KHR
                  </span>
                </div>
              </div>
            </article>
          </div>
        </section>
      </main>

      <!-- ─── Restaurant Social & Contact Footer ──────────────────────────── -->
      <footer
        v-if="hasSocialOrContact"
        class="mx-auto max-w-xl px-4 pt-8 pb-10 border-t border-border/50 text-center space-y-4"
      >
        <!-- Restaurant Identity & Address -->
        <div class="space-y-1">
          <h3 class="text-base font-bold tracking-tight text-foreground">
            {{ restaurant.name }}
          </h3>
          <p v-if="restaurant.address" class="text-xs text-muted-foreground max-w-sm mx-auto">
            <a
              v-if="restaurant.googleMapsUrl"
              :href="formatSocialUrl('googlemaps', restaurant.googleMapsUrl)"
              target="_blank"
              rel="noopener noreferrer"
              class="hover:text-primary transition-colors inline-flex items-center justify-center gap-1 hover:underline"
            >
              <MapPin class="size-3.5 shrink-0 text-primary" />
              <span>{{ restaurant.address }}</span>
            </a>
            <span v-else class="inline-flex items-center justify-center gap-1">
              <MapPin class="size-3.5 shrink-0 text-muted-foreground/70" />
              <span>{{ restaurant.address }}</span>
            </span>
          </p>
        </div>

        <!-- Social Icon Row (matches screenshot: icon row) -->
        <div v-if="activeSocialLinks.length > 0" class="flex items-center justify-center gap-3 pt-1">
          <a
            v-for="item in activeSocialLinks"
            :key="item.name"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            class="flex size-11 items-center justify-center rounded-full border border-border/70 bg-card shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:scale-105 hover:border-primary/50 text-foreground"
            :class="item.hoverClass"
            :title="item.label"
            :aria-label="item.label"
          >
            <SocialIcon :name="item.name" class="size-5" />
          </a>
        </div>

        <!-- Phone Numbers (matches screenshot: phone numbers below icons) -->
        <div
          v-if="parsedPhoneNumbers.length > 0"
          class="flex flex-wrap items-center justify-center gap-2 text-sm font-medium text-foreground pt-0.5"
        >
          <Phone class="size-4 text-primary shrink-0" />
          <template v-for="(phoneNum, idx) in parsedPhoneNumbers" :key="idx">
            <a
              :href="'tel:' + phoneNum.clean"
              class="hover:text-primary transition-colors hover:underline font-semibold"
            >
              {{ phoneNum.display }}
            </a>
            <span v-if="idx < parsedPhoneNumbers.length - 1" class="text-muted-foreground/60 select-none">/</span>
          </template>
        </div>

        <div class="pt-2 space-y-1">
          <p class="text-xs font-medium text-muted-foreground/75">
            Powered by {{ appName }}
          </p>
          <p class="text-[11px] text-muted-foreground/50">
            © {{ currentYear }} {{ restaurant.name }}. All rights reserved.
          </p>
        </div>
      </footer>

      <!-- ─── Read-Only Item Detail Modal (Bottom Sheet on Mobile) ──────────── -->
      <transition
        enter-active-class="transition ease-out duration-200"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition ease-in duration-150"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="selectedItem"
          class="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center p-0 sm:p-4"
        >
          <!-- Backdrop -->
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closeDetail" />

          <!-- Sheet / Modal -->
          <transition
            enter-active-class="transition ease-out duration-300"
            enter-from-class="translate-y-full sm:translate-y-6 sm:opacity-0"
            enter-to-class="translate-y-0 sm:opacity-100"
            leave-active-class="transition ease-in duration-200"
            leave-from-class="translate-y-0 sm:opacity-100"
            leave-to-class="translate-y-full sm:translate-y-6 sm:opacity-0"
          >
            <div
              v-if="selectedItem"
              class="relative w-full sm:max-w-lg bg-background rounded-t-3xl sm:rounded-[2rem] max-h-[90vh] overflow-y-auto shadow-2xl z-10"
            >
              <!-- Mobile drag handle -->
              <div class="sm:hidden absolute top-2.5 left-1/2 -translate-x-1/2 z-10">
                <div class="h-1.5 w-10 rounded-full bg-foreground/20" />
              </div>

              <!-- Close button -->
              <button
                class="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-background/80 backdrop-blur border border-border/50 shadow-sm hover:bg-accent text-foreground transition-colors"
                @click="closeDetail"
              >
                <X class="size-5" />
              </button>

              <!-- Hero image -->
              <div v-if="selectedItem.image" class="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                <div class="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
                  <span
                    v-if="selectedItem.inStock"
                    class="rounded-full bg-[#0A400C] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-md"
                  >
                    {{ $t('menu.inStock') }}
                  </span>
                  <span
                    v-else
                    class="rounded-full bg-red-700/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-md"
                  >
                    {{ $t('menu.soldOut') }}
                  </span>
                </div>
                <img
                  :src="selectedItem.image"
                  :alt="selectedItem.name"
                  loading="lazy"
                  decoding="async"
                  width="500"
                  height="281"
                  class="size-full object-cover"
                  :class="{ 'grayscale opacity-70': !selectedItem.inStock }"
                />
                <div class="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
              </div>

              <div class="p-5 space-y-4">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <h2 class="text-lg font-bold text-foreground">
                      {{ parseBilingualName(selectedItem.name).primary }}
                    </h2>
                    <span
                      v-if="!selectedItem.image"
                      class="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white"
                      :class="selectedItem.inStock ? 'bg-[#0A400C]' : 'bg-red-700/80'"
                    >
                      {{ selectedItem.inStock ? $t('menu.inStock') : $t('menu.soldOut') }}
                    </span>
                  </div>
                  <p
                    v-if="parseBilingualName(selectedItem.name).secondary"
                    class="text-sm font-medium text-foreground/70"
                  >
                    {{ parseBilingualName(selectedItem.name).secondary }}
                  </p>
                </div>

                <div v-if="getItemTags(selectedItem).length > 0" class="flex flex-wrap gap-1.5">
                  <TagBadge
                    v-for="tag in getItemTags(selectedItem)"
                    :key="tag.id"
                    :tag="tag"
                    size="md"
                  />
                </div>

                <p
                  v-if="selectedItem.description"
                  class="text-sm leading-relaxed text-muted-foreground"
                >
                  {{ selectedItem.description }}
                </p>

                <!-- Dual Price Block -->
                <div class="pt-4 border-t border-border flex items-center justify-between gap-3">
                  <div class="flex items-baseline gap-2 flex-wrap">
                    <span class="rounded-xl bg-primary/10 px-3 py-1 text-xl font-bold text-primary">
                      ${{ formatUsd(selectedItem.priceUsd) }}
                    </span>
                    <span class="text-sm text-muted-foreground font-medium">
                      ({{ formatKhr(selectedItem.priceKhr) }} KHR)
                    </span>
                  </div>
                  <span class="text-xs text-muted-foreground italic shrink-0">Display menu</span>
                </div>
              </div>
            </div>
          </transition>
        </div>
      </transition>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead, useSeoMeta } from '@unhead/vue'
import { useI18n } from 'vue-i18n'
import { Utensils, X, Store, Phone, MapPin } from '@lucide/vue'
import SocialIcon from '@/components/SocialIcon.vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import { TagBadge } from '@/components/shared'
import { fetchPublicMenu, type PublicRestaurant, type PublicBannerSlide } from '@/api/menu'
import type { Category, MenuItem, Tag } from '@/types/menu'
import {
  trackMenuItemView,
  trackCategoryFilter,
  trackLanguageSwitched,
} from '@/lib/analytics'

interface TabCategory {
  id: string
  name: string
}

interface CategoryGroup {
  id: string
  name: string
  items: MenuItem[]
}

const route = useRoute()
const slug = computed(() => (route.params.restaurantSlug as string) || '')
const tableNumber = computed(() => (route.query.table as string) || '')
const { locale, t } = useI18n()

const isLoading = ref(true)
const isNotFound = ref(false)

// Restaurant data
const restaurant = ref<PublicRestaurant>({
  name: '',
  slug: '',
  address: '',
  phone: '',
  phoneNumbers: '',
  facebookUrl: '',
  telegramUrl: '',
  instagramUrl: '',
  lineUrl: '',
  tiktokUrl: '',
  googleMapsUrl: '',
  logoUrl: null,
  defaultCurrency: 'KHR',
  defaultLanguage: 'bilingual',
  menuTemplate: 'card-grid',
})

// Social & Contact helpers
function formatSocialUrl(platform: string, raw?: string): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }

  switch (platform) {
    case 'facebook':
      return `https://${trimmed.replace(/^\/+/, '')}`
    case 'telegram':
      if (trimmed.startsWith('@')) {
        return `https://t.me/${trimmed.substring(1)}`
      }
      if (trimmed.includes('t.me')) {
        return `https://${trimmed}`
      }
      return `https://t.me/${trimmed}`
    case 'instagram':
      if (trimmed.startsWith('@')) {
        return `https://instagram.com/${trimmed.substring(1)}`
      }
      if (trimmed.includes('instagram.com')) {
        return `https://${trimmed}`
      }
      return `https://instagram.com/${trimmed}`
    case 'line':
      if (trimmed.startsWith('@')) {
        return `https://line.me/R/ti/p/~${trimmed}`
      }
      if (trimmed.includes('line.me')) {
        return `https://${trimmed}`
      }
      return `https://line.me/R/ti/p/~${trimmed}`
    case 'tiktok':
      if (trimmed.startsWith('@')) {
        return `https://tiktok.com/${trimmed}`
      }
      if (trimmed.includes('tiktok.com')) {
        return `https://${trimmed}`
      }
      return `https://tiktok.com/@${trimmed}`
    case 'googlemaps':
      return `https://${trimmed}`
    default:
      return `https://${trimmed}`
  }
}

const parsedPhoneNumbers = computed(() => {
  const raw = restaurant.value.phoneNumbers || restaurant.value.phone || ''
  if (!raw.trim()) return []

  return raw
    .split(/[\/,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((display) => ({
      display,
      clean: display.replace(/[^\d+]/g, ''),
    }))
})

const activeSocialLinks = computed(() => {
  const list: Array<{
    name: string
    label: string
    url: string
    hoverClass: string
  }> = []

  const r = restaurant.value
  if (r.facebookUrl?.trim()) {
    list.push({
      name: 'facebook',
      label: 'Facebook',
      url: formatSocialUrl('facebook', r.facebookUrl),
      hoverClass: 'hover:text-[#1877F2] hover:bg-[#1877F2]/10',
    })
  }
  if (r.telegramUrl?.trim()) {
    list.push({
      name: 'telegram',
      label: 'Telegram',
      url: formatSocialUrl('telegram', r.telegramUrl),
      hoverClass: 'hover:text-[#229ED9] hover:bg-[#229ED9]/10',
    })
  }
  if (r.instagramUrl?.trim()) {
    list.push({
      name: 'instagram',
      label: 'Instagram',
      url: formatSocialUrl('instagram', r.instagramUrl),
      hoverClass: 'hover:text-[#E4405F] hover:bg-[#E4405F]/10',
    })
  }
  if (r.lineUrl?.trim()) {
    list.push({
      name: 'line',
      label: 'LINE',
      url: formatSocialUrl('line', r.lineUrl),
      hoverClass: 'hover:text-[#06C755] hover:bg-[#06C755]/10',
    })
  }
  if (r.tiktokUrl?.trim()) {
    list.push({
      name: 'tiktok',
      label: 'TikTok',
      url: formatSocialUrl('tiktok', r.tiktokUrl),
      hoverClass: 'hover:text-foreground hover:bg-muted',
    })
  }
  if (r.googleMapsUrl?.trim()) {
    list.push({
      name: 'googlemaps',
      label: 'Google Maps',
      url: formatSocialUrl('googlemaps', r.googleMapsUrl),
      hoverClass: 'hover:text-[#EA4335] hover:bg-[#EA4335]/10',
    })
  }

  return list
})

const hasSocialOrContact = computed(() => {
  return (
    activeSocialLinks.value.length > 0 ||
    parsedPhoneNumbers.value.length > 0 ||
    !!restaurant.value.address
  )
})

const currentYear = new Date().getFullYear()
const appName = import.meta.env.VITE_APP_NAME || 'MenuGen'

// Banner Slider state
const banners = ref<PublicBannerSlide[]>([])
const currentSlide = ref(0)
let slideTimer: any = null

function startSlideTimer() {
  stopSlideTimer()
  if (banners.value.length > 1) {
    slideTimer = setInterval(() => {
      currentSlide.value = (currentSlide.value + 1) % banners.value.length
    }, 5000)
  }
}

function stopSlideTimer() {
  if (slideTimer) {
    clearInterval(slideTimer)
    slideTimer = null
  }
}

// Categories & Items
const publicCategories = ref<Category[]>([])
const categoryTabs = computed<TabCategory[]>(() => [
  { id: 'all', name: t('menu.allCategories') },
  ...publicCategories.value.map((category) => ({
    id: category.id,
    name: localizedCategoryName(category),
  })),
])
const activeCategory = ref<string>('all')
const activeTag = ref<string>('all')
const categoriesWithItems = computed<CategoryGroup[]>(() =>
  publicCategories.value.flatMap((category) => {
    if (!Array.isArray(category.items) || category.items.length === 0) return []
    const name = localizedCategoryName(category)
    const items = category.items
      .map((item) => ({ ...item, categoryId: category.id, category: name }))
      .sort((a, b) => Number(b.inStock) - Number(a.inStock))
    return [{ id: category.id, name, items }]
  }),
)

function localizedCategoryName(category: Category) {
  return locale.value.startsWith('km') ? category.nameKm?.trim() || category.name : category.name
}

async function loadMenu() {
  if (!slug.value) {
    isNotFound.value = true
    isLoading.value = false
    return
  }

  isLoading.value = true
  isNotFound.value = false

  try {
    const data = await fetchPublicMenu(slug.value)
    restaurant.value = data.restaurant
    banners.value = data.banners || []
    currentSlide.value = 0

    publicCategories.value = data.categories
    activeTag.value = 'all'

    startSlideTimer()
  } catch (err: any) {
    if (err?.response?.status === 404) {
      isNotFound.value = true
    } else {
      console.error('Failed to fetch public menu', err)
      isNotFound.value = true
    }
  } finally {
    isLoading.value = false
  }
}

// ─── SEO Metadata & JSON-LD Structured Data ──────────────────────────────────
const pageTitle = computed(() => {
  if (isNotFound.value) return 'Restaurant Not Found | MenuGen Pro'
  if (!restaurant.value.name) return 'Digital Menu | MenuGen Pro'
  return `${restaurant.value.name} Menu`
})

const pageDescription = computed(() => {
  if (isNotFound.value) return 'The requested restaurant menu could not be found.'
  const parts: string[] = []
  if (restaurant.value.address) parts.push(restaurant.value.address)
  if (parsedPhoneNumbers.value.length > 0) parts.push(`Tel: ${parsedPhoneNumbers.value[0].display}`)
  if (parts.length > 0) {
    return `${restaurant.value.name} — ${parts.join(' • ')}. Browse dishes, prices, and special offerings on our digital menu.`
  }
  return `Explore the bilingual digital menu for ${restaurant.value.name}. Browse dishes, drinks, and prices online.`
})

const ogImage = computed(() => {
  if (restaurant.value.logoUrl) return restaurant.value.logoUrl
  if (banners.value.length > 0 && banners.value[0].imageUrl) return banners.value[0].imageUrl
  if (typeof window !== 'undefined') return `${window.location.origin}/icons.svg`
  return 'https://menugen.pro/icons.svg'
})

const canonicalUrl = computed(() => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/m/${slug.value}`
  }
  return `https://menugen.pro/m/${slug.value}`
})

useSeoMeta({
  title: () => pageTitle.value,
  description: () => pageDescription.value,
  ogTitle: () => pageTitle.value,
  ogDescription: () => pageDescription.value,
  ogImage: () => ogImage.value,
  ogType: 'website',
  ogUrl: () => canonicalUrl.value,
  twitterCard: 'summary_large_image',
  twitterTitle: () => pageTitle.value,
  twitterDescription: () => pageDescription.value,
  twitterImage: () => ogImage.value,
})

const jsonLdSchema = computed(() => {
  if (!restaurant.value.name || isNotFound.value) return null

  const menuSections = categoriesWithItems.value.map((cat) => ({
    '@type': 'MenuSection',
    name: cat.name,
    hasMenuItem: cat.items.map((item) => ({
      '@type': 'MenuItem',
      name: item.name,
      description: item.description || undefined,
      image: item.image || item.imageUrl || undefined,
      offers: {
        '@type': 'Offer',
        price: item.priceUsd ? item.priceUsd.toFixed(2) : undefined,
        priceCurrency: 'USD',
      },
    })),
  }))

  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: restaurant.value.name,
    url: canonicalUrl.value,
    servesCuisine: ['Khmer', 'Asian'],
  }

  if (ogImage.value) {
    schema.image = ogImage.value
  }

  if (restaurant.value.phone) {
    schema.telephone = restaurant.value.phone
  }

  if (restaurant.value.address) {
    schema.address = {
      '@type': 'PostalAddress',
      streetAddress: restaurant.value.address,
      addressCountry: 'KH',
    }
  }

  if (menuSections.length > 0) {
    schema.hasMenu = {
      '@type': 'Menu',
      name: `${restaurant.value.name} Menu`,
      hasMenuSection: menuSections,
    }
  }

  return schema
})

useHead({
  link: [
    {
      rel: 'canonical',
      href: () => canonicalUrl.value,
    },
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: computed(() => (jsonLdSchema.value ? JSON.stringify(jsonLdSchema.value) : '')),
    },
  ],
})

watch(slug, () => {
  loadMenu()
})

watch(locale, (newLang, oldLang) => {
  if (newLang !== oldLang && !isLoading.value && !isNotFound.value) {
    trackLanguageSwitched(newLang, oldLang, {
      restaurant_slug: slug.value,
      restaurant_name: restaurant.value.name,
    })
  }
})

onMounted(() => {
  loadMenu()
})

onUnmounted(() => {
  stopSlideTimer()
})

// Displayed categories for Card-Grid layout
const displayedCategories = computed(() => {
  let groups = categoriesWithItems.value

  if (activeCategory.value !== 'all') {
    groups = groups.filter((g) => g.id === activeCategory.value)
  }

  if (activeTag.value !== 'all') {
    groups = groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          (item.tags ?? []).some((tag) => tag.id === activeTag.value),
        ),
      }))
      .filter((group) => group.items.length > 0)
  }

  return groups
})

const tagTabs = computed<Tag[]>(() => {
  const map = new Map<string, Tag>()
  for (const group of categoriesWithItems.value) {
    for (const item of group.items) {
      for (const tag of item.tags ?? []) {
        if (!map.has(tag.id)) map.set(tag.id, tag)
      }
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
})

// Helper: Bilingual item name parser
function parseBilingualName(name: string) {
  if (!name) return { primary: '', secondary: '' }
  if (name.includes(' / ')) {
    const [primary, ...rest] = name.split(' / ')
    return { primary: primary.trim(), secondary: rest.join(' / ').trim() }
  }
  if (name.includes('/')) {
    const [primary, ...rest] = name.split('/')
    return { primary: primary.trim(), secondary: rest.join('/').trim() }
  }
  if (name.includes('\n')) {
    const [primary, ...rest] = name.split('\n')
    return { primary: primary.trim(), secondary: rest.join(' ').trim() }
  }
  return { primary: name.trim(), secondary: '' }
}

// Helper: Item tags
function getItemTags(item: MenuItem): Tag[] {
  if (Array.isArray(item.tags) && item.tags.length > 0) {
    return item.tags.filter((tag) => Boolean(tag?.id && tag?.name))
  }
  return []
}

// Item detail dialog state
const selectedItem = ref<MenuItem | null>(null)

function selectCategory(cat: TabCategory) {
  if (activeCategory.value === cat.id) return
  activeCategory.value = cat.id
  trackCategoryFilter(cat.name, cat.id, slug.value)
}

function openDetail(item: MenuItem) {
  selectedItem.value = item
  trackMenuItemView({
    id: item.id,
    name: item.name,
    priceUsd: item.priceUsd,
    priceKhr: item.priceKhr,
    categoryId: item.categoryId,
    category: item.category,
    restaurantSlug: slug.value,
    restaurantName: restaurant.value.name,
    tableNumber: tableNumber.value || undefined,
  })
}

function closeDetail() {
  selectedItem.value = null
}

// Formatting helpers
const formatKhr = (value: number) => {
  return (value || 0).toLocaleString('en-US')
}

const formatUsd = (value: number) => {
  return Number(value || 0).toFixed(2)
}
</script>

<style scoped>
.customer-menu {
  --primary: #1B4332;
}

/* Hide scrollbar for the category tabs */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* Limit description to 2 lines on cards */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
/* Cards: subtle lift + ring on hover */
.customer-menu :deep(.group:hover) {
  will-change: transform;
}

/* Smoother image hover zoom */
.group img {
  backface-visibility: hidden;
}

/* Tab buttons: slight background highlight on hover */
nav button:hover {
  background: linear-gradient(to top, hsl(var(--primary) / 0.06), transparent);
  border-radius: 0.5rem 0.5rem 0 0;
}

/* Banner: softer edge blend */
.banner-slide {
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}
</style>
