<template>
  <div class="min-h-screen bg-muted/20 pb-20">
    <!-- Simple Header -->
    <header class="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
      <div class="mx-auto max-w-xl px-4 py-4">
        <h1 class="text-xl font-bold tracking-tight text-foreground">{{ restaurant.name }}</h1>
        <p class="text-xs text-muted-foreground">{{ restaurant.address }}</p>
      </div>

      <!-- Category Tabs -->
      <div class="mx-auto max-w-xl px-4">
        <div class="flex gap-2 overflow-x-auto pb-3 no-scrollbar">
          <button
            v-for="cat in categories"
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
    <main class="mx-auto max-w-xl px-4 py-6">
      <!-- Empty State -->
      <div v-if="filteredItems.length === 0" class="flex flex-col items-center justify-center gap-2 py-20 text-center">
        <Utensils class="size-10 text-muted-foreground/40" />
        <p class="text-sm font-medium text-foreground">No items found</p>
        <p class="text-xs text-muted-foreground">There are no items in this category yet.</p>
      </div>

      <!-- Responsive Grid: 1 column on mobile, 2 on tablet, 3 on desktop -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          class="overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md flex flex-col cursor-pointer"
          @click="openDetail(item)"
        >
          <!-- Full-width, uncropped-feeling hero image -->
          <div class="aspect-[16/10] w-full overflow-hidden bg-muted">
            <img
              :src="item.image"
              :alt="item.name"
              loading="lazy"
              class="size-full object-cover"
            />
          </div>

          <div class="flex flex-col p-3.5 flex-grow">
            <h3 class="text-base font-semibold text-foreground">{{ item.name }}</h3>
            <p class="mt-1 text-sm leading-snug text-muted-foreground flex-grow line-clamp-2">
              {{ item.description }}
            </p>

            <span class="mt-3 text-base font-bold text-primary">
              {{ formatKhr(item.priceKhr) }} KHR
            </span>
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
        <div
          class="absolute inset-0 bg-black/50"
          @click="closeDetail"
        ></div>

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
                :src="selectedItem.image"
                :alt="selectedItem.name"
                class="size-full object-cover"
              />
            </div>

            <div class="p-4">
              <h2 class="text-lg font-semibold text-foreground">{{ selectedItem.name }}</h2>
              <p class="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {{ selectedItem.description }}
              </p>
              <span class="mt-3 block text-lg font-bold text-primary">
                {{ formatKhr(selectedItem.priceKhr) }} KHR
              </span>
            </div>
          </div>
        </transition>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Utensils, X } from '@lucide/vue'

// Interfaces
interface MenuItem {
  id: string
  name: string
  description: string
  priceKhr: number
  image: string
  category: string
}

interface Category {
  id: string
  name: string
}

// Restaurant data
const restaurant = {
  name: 'Mekong Table',
  address: '#12, St. 240, Phnom Penh, Cambodia'
}

// Categories
const categories = ref<Category[]>([
  { id: 'all', name: 'All' },
  { id: 'appetizers', name: 'Appetizers' },
  { id: 'main-course', name: 'Main Course' },
  { id: 'desserts', name: 'Desserts' },
  { id: 'drinks', name: 'Drinks' },
])

// Active category filter
const activeCategory = ref<string>('all')

// Menu items
const items = ref<MenuItem[]>([
  { id: '1', name: 'Khmer Spring Rolls', description: 'Rice paper rolls with shrimp, herbs, and vermicelli, served with peanut dip', priceKhr: 26000, image: 'https://picsum.photos/seed/spring-rolls/800/500', category: 'appetizers' },
  { id: '2', name: 'Crispy Fried Calamari', description: 'Lightly battered squid rings served with lime-chili dip', priceKhr: 32000, image: 'https://picsum.photos/seed/calamari/800/500', category: 'appetizers' },
  { id: '3', name: 'Lok Lak', description: 'Stir-fried beef cubes with pepper sauce, served over rice and salad', priceKhr: 30000, image: 'https://picsum.photos/seed/lok-lak/800/500', category: 'main-course' },
  { id: '4', name: 'Amok Trey', description: 'Steamed fish curry with coconut milk and kroeung, wrapped in banana leaf', priceKhr: 34000, image: 'https://picsum.photos/seed/amok-trey/800/500', category: 'main-course' },
  { id: '5', name: 'Sticky Rice with Mango', description: 'Sweet sticky rice served with fresh mango and coconut cream', priceKhr: 14000, image: 'https://picsum.photos/seed/sticky-rice/800/500', category: 'desserts' },
  { id: '6', name: 'Iced Coffee', description: 'Cambodian-style coffee with condensed milk over ice', priceKhr: 8000, image: 'https://picsum.photos/seed/iced-coffee/800/500', category: 'drinks' },
])

// Computed properties
const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return items.value
  return items.value.filter(item => item.category === activeCategory.value)
})

// Item detail dialog state
const selectedItem = ref<MenuItem | null>(null)

function openDetail(item: MenuItem) {
  selectedItem.value = item
}

function closeDetail() {
  selectedItem.value = null
}

// Utility function
const formatKhr = (value: number) => {
  return value.toLocaleString('en-US')
}
</script>

<style scoped>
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
}

@media (min-width: 1024px) {
  .max-w-xl {
    max-width: 48rem;
  }
}
</style>