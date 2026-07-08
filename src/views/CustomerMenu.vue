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

      <!-- Vertical list, mobile-first -->
      <div v-else class="flex flex-col gap-4">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          class="overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md"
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

          <div class="flex flex-col p-3.5">
            <h3 class="text-base font-semibold text-foreground">{{ item.name }}</h3>
            <p class="mt-1 text-sm leading-snug text-muted-foreground">
              {{ item.description }}
            </p>

            <div class="mt-3 flex items-center justify-between">
              <span class="text-base font-bold text-primary">
                {{ formatKhr(item.priceKhr) }} KHR
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Utensils } from '@lucide/vue'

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

const restaurant = {
  name: 'Mekong Table',
  address: '#12, St. 240, Phnom Penh, Cambodia'
}

const categories = ref<Category[]>([
  { id: 'all', name: 'All' },
  { id: 'appetizers', name: 'Appetizers' },
  { id: 'main-course', name: 'Main Course' },
  { id: 'desserts', name: 'Desserts' },
  { id: 'drinks', name: 'Drinks' },
])

const activeCategory = ref<string>('all')

const items = ref<MenuItem[]>([
  { id: '1', name: 'Khmer Spring Rolls', description: 'Rice paper rolls with shrimp, herbs, and vermicelli, served with peanut dip', priceKhr: 26000, image: 'https://picsum.photos/seed/spring-rolls/800/500', category: 'appetizers' },
  { id: '2', name: 'Crispy Fried Calamari', description: 'Lightly battered squid rings served with lime-chili dip', priceKhr: 32000, image: 'https://picsum.photos/seed/calamari/800/500', category: 'appetizers' },
  { id: '3', name: 'Lok Lak', description: 'Stir-fried beef cubes with pepper sauce, served over rice and salad', priceKhr: 30000, image: 'https://picsum.photos/seed/lok-lak/800/500', category: 'main-course' },
  { id: '4', name: 'Amok Trey', description: 'Steamed fish curry with coconut milk and kroeung, wrapped in banana leaf', priceKhr: 34000, image: 'https://picsum.photos/seed/amok-trey/800/500', category: 'main-course' },
  { id: '5', name: 'Sticky Rice with Mango', description: 'Sweet sticky rice served with fresh mango and coconut cream', priceKhr: 14000, image: 'https://picsum.photos/seed/sticky-rice/800/500', category: 'desserts' },
  { id: '6', name: 'Iced Coffee', description: 'Cambodian-style coffee with condensed milk over ice', priceKhr: 8000, image: 'https://picsum.photos/seed/iced-coffee/800/500', category: 'drinks' },
])

const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return items.value
  return items.value.filter(item => item.category === activeCategory.value)
})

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
</style>