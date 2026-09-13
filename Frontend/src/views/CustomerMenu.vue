<template>
  <div class="customer-menu min-h-screen bg-muted/20 pb-20" :class="`template-${menuTemplate}`">
    <!-- Loading State -->
    <div v-if="isLoading" class="mx-auto max-w-xl px-4 py-8 space-y-6">
      <div class="flex items-center gap-3">
        <div class="size-12 rounded-full bg-muted animate-pulse shrink-0" />
        <div class="space-y-2 flex-1">
          <div class="h-5 w-40 bg-muted animate-pulse rounded" />
          <div class="h-3 w-56 bg-muted animate-pulse rounded" />
        </div>
      </div>
      <div class="flex gap-2">
        <div v-for="n in 4" :key="n" class="h-8 w-20 bg-muted animate-pulse rounded-full" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
        <div v-for="n in 6" :key="n" class="rounded-xl border bg-card p-3 space-y-3">
          <div class="aspect-[16/10] w-full rounded-lg bg-muted animate-pulse" />
          <div class="h-4 w-3/4 bg-muted animate-pulse rounded" />
          <div class="h-3 w-full bg-muted animate-pulse rounded" />
          <div class="h-4 w-1/3 bg-muted animate-pulse rounded" />
        </div>
      </div>
    </div>

    <!-- Not Found State -->
    <div
      v-else-if="isNotFound"
      class="flex min-h-[70vh] flex-col items-center justify-center gap-3 px-4 text-center"
    >
      <div class="rounded-full bg-muted p-4">
        <Store class="size-10 text-muted-foreground/60" />
      </div>
      <h2 class="text-xl font-bold tracking-tight text-foreground">Restaurant Not Found</h2>
      <p class="max-w-sm text-sm text-muted-foreground">
        We couldn't find any menu for "<span class="font-medium text-foreground">{{ slug }}</span>".
        Please check the URL and try again.
      </p>
    </div>

    <!-- Main Content -->
    <template v-else>
      <!-- Hero Banner Slider (Rendered only when active banners exist) -->
      <div
        v-if="banners.length > 0"
        class="relative mx-auto w-full overflow-hidden bg-black/95 shadow-sm"
        :class="containerWidthClass"
        @mouseenter="stopSlideTimer"
        @mouseleave="startSlideTimer"
      >
        <div class="relative aspect-[21/9] sm:aspect-[24/9] w-full overflow-hidden">
          <transition-group
            enter-active-class="transition-opacity duration-500 ease-in-out"
            enter-from-class="opacity-0"
            enter-to-class="opacity-100"
            leave-active-class="transition-opacity duration-500 ease-in-out absolute inset-0"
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
                :alt="banner.title || 'Banner slide'"
                class="size-full object-cover"
              />
              <div
                v-if="banner.title || banner.subtitle"
                class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-4 sm:p-6"
              >
                <h2 v-if="banner.title" class="text-base sm:text-xl font-bold text-white tracking-tight">
                  {{ banner.title }}
                </h2>
                <p v-if="banner.subtitle" class="text-xs sm:text-sm text-white/90 font-medium line-clamp-2 mt-0.5">
                  {{ banner.subtitle }}
                </p>
              </div>
            </div>
          </transition-group>

          <!-- Slide Dots -->
          <div
            v-if="banners.length > 1"
            class="absolute bottom-2.5 left-0 right-0 flex justify-center gap-1.5 z-10"
          >
            <button
              v-for="(_, idx) in banners"
              :key="idx"
              class="h-1.5 rounded-full transition-all duration-300"
              :class="currentSlide === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'"
              @click="currentSlide = idx"
            />
          </div>
        </div>
      </div>

      <!-- Sticky Header -->
      <header class="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div class="mx-auto px-4 py-4 flex items-center gap-3" :class="containerWidthClass">
          <div
            v-if="restaurant.logoUrl"
            class="size-12 overflow-hidden rounded-full border bg-muted shrink-0"
          >
            <img :src="restaurant.logoUrl" :alt="restaurant.name" class="size-full object-cover" />
          </div>
          <div>
            <h1 class="text-xl tracking-tight text-foreground" :class="titleTypographyClass">
              {{ restaurant.name }}
            </h1>
            <p v-if="restaurant.address" class="text-xs text-muted-foreground">{{ restaurant.address }}</p>
            <p v-if="restaurant.phone" class="text-xs text-muted-foreground">{{ restaurant.phone }}</p>
          </div>
        </div>

        <!-- Category Tabs -->
        <div class="mx-auto px-4" :class="containerWidthClass">
          <div class="flex gap-2 overflow-x-auto pb-3 no-scrollbar">
            <button
              v-for="cat in categoryTabs"
              :key="cat.id"
              class="shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors"
              :class="activeCategory === cat.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-background text-muted-foreground hover:bg-accent'"
              @click="activeCategory = cat.id"
            >
              {{ cat.name }}
            </button>
          </div>
        </div>
      </header>

      <!-- Menu Items -->
      <main class="mx-auto px-4 py-6" :class="containerWidthClass">
        <!-- Empty State -->
        <div
          v-if="filteredItems.length === 0"
          class="flex flex-col items-center justify-center gap-2 py-20 text-center"
        >
          <Utensils class="size-10 text-muted-foreground/40" />
          <p class="text-sm font-medium text-foreground">No items found</p>
          <p class="text-xs text-muted-foreground">There are no items in this category yet.</p>
        </div>

        <!-- Responsive Grid: 1 column on mobile, 2 on tablet, 3 on desktop -->
        <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            v-for="item in filteredItems"
            :key="item.id"
            class="overflow-hidden border bg-card shadow-sm transition-all flex flex-col cursor-pointer"
            :class="cardStyleClass"
            @click="openDetail(item)"
          >
            <!-- Hero image -->
            <div class="aspect-[16/10] w-full overflow-hidden bg-muted">
              <img
                v-if="item.image"
                :src="item.image"
                :alt="item.name"
                loading="lazy"
                class="size-full object-cover transition-transform duration-300 hover:scale-105"
              />
              <div v-else class="flex size-full items-center justify-center text-muted-foreground/40">
                <Utensils class="size-8" />
              </div>
            </div>

            <div class="flex flex-col p-3.5 flex-grow">
              <h3 class="text-base text-foreground" :class="itemTitleTypographyClass">{{ item.name }}</h3>
              <p
                v-if="item.description"
                class="mt-1 text-sm leading-snug text-muted-foreground flex-grow line-clamp-2"
              >
                {{ item.description }}
              </p>

              <div class="mt-3 flex items-baseline justify-between">
                <span class="text-base font-bold text-primary">
                  {{ formatKhr(item.priceKhr) }} KHR
                </span>
                <span v-if="item.priceUsd" class="text-xs text-muted-foreground font-medium">
                  ${{ Number(item.priceUsd).toFixed(2) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <!-- Item Detail Dialog (bottom sheet on mobile) -->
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
          class="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center"
        >
          <!-- Backdrop -->
          <div class="absolute inset-0 bg-black/50" @click="closeDetail" />

          <!-- Sheet / Modal -->
          <transition
            enter-active-class="transition ease-out duration-250"
            enter-from-class="translate-y-full sm:translate-y-4 sm:opacity-0"
            enter-to-class="translate-y-0 sm:opacity-100"
            leave-active-class="transition ease-in duration-150"
            leave-from-class="translate-y-0 sm:opacity-100"
            leave-to-class="translate-y-full sm:translate-y-4 sm:opacity-0"
          >
            <div
              v-if="selectedItem"
              class="relative w-full sm:max-w-md bg-background rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto"
            >
              <!-- Close button -->
              <button
                class="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-background/80 backdrop-blur hover:bg-accent"
                @click="closeDetail"
              >
                <X class="size-5" />
              </button>

              <!-- Hero image -->
              <div class="aspect-[16/10] w-full overflow-hidden bg-muted">
                <img
                  v-if="selectedItem.image"
                  :src="selectedItem.image"
                  :alt="selectedItem.name"
                  class="size-full object-cover"
                />
                <div v-else class="flex size-full items-center justify-center text-muted-foreground/40">
                  <Utensils class="size-10" />
                </div>
              </div>

              <div class="p-4">
                <h2 class="text-lg font-semibold text-foreground">{{ selectedItem.name }}</h2>
                <p
                  v-if="selectedItem.description"
                  class="mt-1.5 text-sm leading-relaxed text-muted-foreground"
                >
                  {{ selectedItem.description }}
                </p>
                <div class="mt-3 flex items-baseline gap-2">
                  <span class="text-lg font-bold text-primary">
                    {{ formatKhr(selectedItem.priceKhr) }} KHR
                  </span>
                  <span v-if="selectedItem.priceUsd" class="text-sm text-muted-foreground">
                    (${{ Number(selectedItem.priceUsd).toFixed(2) }})
                  </span>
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
import { Utensils, X, Store } from '@lucide/vue'
import { fetchPublicMenu, type PublicRestaurant, type PublicBannerSlide } from '@/api/menu'
import type { MenuItem } from '@/types/menu'

interface TabCategory {
  id: string
  name: string
}

const route = useRoute()
const slug = computed(() => (route.params.restaurantSlug as string) || '')

const isLoading = ref(true)
const isNotFound = ref(false)

// Restaurant data
const restaurant = ref<PublicRestaurant>({
  name: '',
  slug: '',
  address: '',
  phone: '',
  logoUrl: null,
  defaultCurrency: 'KHR',
  defaultLanguage: 'bilingual',
  menuTemplate: 'classic',
})

// Active template variant
const menuTemplate = computed<'classic' | 'modern' | 'minimal'>(() => {
  const t = restaurant.value.menuTemplate?.toLowerCase()
  if (t === 'modern' || t === 'minimal') return t
  return 'classic'
})

// Template design classes
const containerWidthClass = computed(() => {
  if (menuTemplate.value === 'modern') return 'max-w-2xl'
  return 'max-w-xl'
})

const titleTypographyClass = computed(() => {
  if (menuTemplate.value === 'classic') return 'font-serif font-bold text-foreground'
  if (menuTemplate.value === 'modern') return 'font-sans font-extrabold tracking-tight text-foreground'
  return 'font-sans font-semibold tracking-wide text-foreground'
})

const itemTitleTypographyClass = computed(() => {
  if (menuTemplate.value === 'classic') return 'font-serif font-bold text-foreground'
  if (menuTemplate.value === 'modern') return 'font-sans font-bold tracking-tight text-foreground'
  return 'font-sans font-medium text-foreground'
})

const cardStyleClass = computed(() => {
  if (menuTemplate.value === 'modern') {
    return 'rounded-2xl border-border/60 hover:shadow-lg hover:-translate-y-0.5'
  }
  if (menuTemplate.value === 'minimal') {
    return 'rounded-lg border-border/40 shadow-none hover:border-primary/50'
  }
  return 'rounded-xl border-border hover:shadow-md'
})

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
const categoryTabs = ref<TabCategory[]>([{ id: 'all', name: 'All' }])
const activeCategory = ref<string>('all')
const items = ref<MenuItem[]>([])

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

    // Build tabs from backend categories
    const tabs: TabCategory[] = [{ id: 'all', name: 'All' }]
    const allItems: MenuItem[] = []

    for (const cat of data.categories) {
      tabs.push({ id: cat.id, name: cat.name })
      if (Array.isArray(cat.items)) {
        for (const item of cat.items) {
          allItems.push({
            ...item,
            categoryId: cat.id,
            category: cat.name,
          })
        }
      }
    }

    categoryTabs.value = tabs
    items.value = allItems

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

watch(slug, () => {
  loadMenu()
})

onMounted(() => {
  loadMenu()
})

onUnmounted(() => {
  stopSlideTimer()
})

// Filtered items based on active tab
const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return items.value
  return items.value.filter(
    (item) => item.categoryId === activeCategory.value || item.category === activeCategory.value,
  )
})

// Item detail dialog state
const selectedItem = ref<MenuItem | null>(null)

function openDetail(item: MenuItem) {
  selectedItem.value = item
}

function closeDetail() {
  selectedItem.value = null
}

// Format KHR currency
const formatKhr = (value: number) => {
  return (value || 0).toLocaleString('en-US')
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

/* Limit description to 2 lines on the grid card */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Responsive adjustments */
@media (min-width: 640px) {
  .max-w-xl {
    max-width: 36rem;
  }
  .max-w-2xl {
    max-width: 42rem;
  }
}

@media (min-width: 1024px) {
  .max-w-xl {
    max-width: 48rem;
  }
  .max-w-2xl {
    max-width: 56rem;
  }
}
</style>