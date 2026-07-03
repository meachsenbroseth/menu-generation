<template>
  <div class="min-h-screen bg-[#f9f9f7] pb-12 antialiased">
    <!-- Restaurant banner -->
    <div class="relative w-full h-40 sm:h-56 md:h-72 overflow-hidden">
      <img :src="restaurant.bannerImage" :alt="restaurant.name" class="size-full object-cover" />
      <!-- Gradient scrim for text legibility -->
      <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"></div>

      <!-- Restaurant identity -->
      <div class="absolute inset-x-0 bottom-0 px-4 sm:px-6 pb-4 sm:pb-6 flex items-end gap-3 sm:gap-4">
        <div class="flex size-11 sm:size-14 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-[var(--primary)] text-white shadow-xl ring-4 ring-[#f9f9f7]/20 backdrop-blur-sm">
          <MapPin class="size-5 sm:size-7" />
        </div>
        <div class="min-w-0 flex-1">
          <h1 class="text-lg sm:text-2xl md:text-3xl font-extrabold leading-tight tracking-tight text-white drop-shadow-lg truncate">
            {{ restaurant.name }}
          </h1>
          <p class="mt-1 flex items-center gap-2 text-[10px] sm:text-xs font-medium uppercase tracking-widest text-white/80">
            <span class="inline-block size-1.5 sm:size-2 rounded-full bg-emerald-400 animate-pulse"></span>
            {{ restaurant.tagline }}
          </p>
        </div>
      </div>
    </div>

    <!-- Category tabs (Sticky Pills) -->
    <div class="sticky top-0 z-20 bg-[#f9f9f7]/90 backdrop-blur-xl border-b border-slate-200/80 shadow-sm">
      <div class="flex gap-2 overflow-x-auto px-3 sm:px-4 py-2.5 sm:py-3 no-scrollbar scroll-pl-4">
        <button v-for="cat in categories" :key="cat.id"
          class="flex shrink-0 items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors duration-200 focus:outline-none"
          :class="activeCategory === cat.id
              ? 'bg-[var(--primary)] text-white shadow-md shadow-[var(--primary)]/20'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'"
          @click="activeCategory = cat.id">
          <component :is="cat.icon" class="size-3.5 sm:size-4" />
          {{ cat.label }}
        </button>
      </div>
    </div>

    <!-- Section heading -->
    <div class="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
      <div class="flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-6">
        <div class="flex items-center justify-center size-9 sm:size-10 rounded-xl bg-[var(--primary)]/10 text-[var(--primary)] shrink-0">
          <component :is="activeConfig.icon" class="size-4 sm:size-5" />
        </div>
        <div class="min-w-0">
          <h2 class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
            {{ activeHeading.title }}
          </h2>
          <p class="text-xs sm:text-sm text-slate-400 font-medium truncate">{{ activeHeading.titleKh }}</p>
        </div>
      </div>

      <!-- Responsive grid -->
      <div class="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        <div v-for="item in filteredItems" :key="item.id"
          class="menu-card group bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:ring-2 hover:ring-[var(--primary)]/10 overflow-hidden flex flex-col">

          <!-- Image Container -->
          <div class="relative overflow-hidden bg-slate-100 aspect-[4/3]">
            <img :src="item.image" :alt="item.nameEn" class="size-full object-cover" />

            <!-- Tags (top-left) -->
            <div v-if="item.tags?.length" class="absolute top-2 sm:top-3 left-2 sm:left-3 flex flex-col gap-1 sm:gap-1.5 items-start">
              <span v-for="tag in item.tags" :key="tag"
                class="px-2 sm:px-2.5 py-0.5 sm:py-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide rounded-full shadow-sm backdrop-blur-md"
                :class="tagStyle(tag)">
                {{ tag }}
              </span>
            </div>

            <!-- Price pill (bottom-right) -->
            <div class="absolute bottom-2 sm:bottom-3 right-2 sm:right-3 bg-black/40 backdrop-blur-md text-white text-sm sm:text-base font-extrabold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl shadow-lg ring-1 ring-white/10">
              {{ formatUsd(item.priceUsd) }}
            </div>
          </div>

          <!-- Content -->
          <div class="flex flex-col flex-1 p-4 sm:p-5">
            <div class="flex items-baseline justify-between gap-2 mb-1">
              <h3 class="text-sm sm:text-base font-bold leading-tight text-slate-900 truncate">
                {{ item.nameEn }}
              </h3>
              <span class="text-xs text-slate-400 font-medium shrink-0">{{ item.nameKh }}</span>
            </div>

            <p class="text-xs sm:text-sm text-slate-500 leading-relaxed line-clamp-2 mb-3 sm:mb-4">{{ item.description }}</p>

            <!-- Footer -->
            <div class="mt-auto flex items-center justify-between pt-3 sm:pt-4 border-t border-slate-100">
              <div class="flex flex-col">
                <span class="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400">Price</span>
                <span class="text-xs sm:text-sm font-semibold text-slate-700">{{ formatKhr(item.priceKhr) }}</span>
              </div>

              <!-- Decorative Add Button -->
              <button class="flex items-center justify-center size-8 sm:size-9 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--primary)]/50">
                <Plus class="size-4 sm:size-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-if="!filteredItems.length" class="text-center py-16 sm:py-20 flex flex-col items-center gap-4">
        <div class="size-14 sm:size-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-300">
          <Search class="size-7 sm:size-8" />
        </div>
        <p class="text-sm sm:text-base text-slate-500 font-medium">No items in this category yet.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Search,
  MapPin,
  Wine,
  Utensils,
  IceCreamCone,
  Cookie,
  Plus,
} from '@lucide/vue'

// ---------- Types ----------
interface MenuItem {
  id: string
  nameEn: string
  nameKh: string
  description: string
  priceUsd: number
  priceKhr: number
  image: string
  category: string
  tags?: string[]
}

interface CategoryConfig {
  id: string
  label: string
  labelKh: string
  icon: any
  accent: string
}

// ---------- Dummy Data ----------
const restaurant = {
  name: 'MenuGen Bistro',
  tagline: 'Modern Khmer Fusion',
  bannerImage: 'https://picsum.photos/seed/menugen-banner/1200/500',
}

const categories: CategoryConfig[] = [
  { id: 'drinks', label: 'Drinks', labelKh: 'ភេសជ្ជៈ', icon: Wine, accent: 'text-orange-400' },
  { id: 'main-dishes', label: 'Main Dishes', labelKh: 'ម្ហូបពិសេស', icon: Utensils, accent: 'text-amber-500' },
  { id: 'desserts', label: 'Desserts', labelKh: 'បង្អែម', icon: IceCreamCone, accent: 'text-pink-400' },
  { id: 'side-snacks', label: 'Side Snacks', labelKh: 'ចំណីម្ហូបចំហៀង', icon: Cookie, accent: 'text-lime-500' },
]

const sectionHeadings: Record<string, { title: string; titleKh: string }> = {
  drinks: { title: 'Refreshments', titleKh: 'ភេសជ្ជៈ' },
  'main-dishes': { title: 'Signature Mains', titleKh: 'ម្ហូបពិសេស' },
  desserts: { title: 'Sweet Endings', titleKh: 'បង្អែម' },
  'side-snacks': { title: 'Side Snacks', titleKh: 'ចំណីម្ហូបចំហៀង' },
}

const menuItems: MenuItem[] = [
  {
    id: '1',
    nameEn: 'Iced Lime Soda',
    nameKh: 'ទឹកក្រូចឆមារ',
    description: 'Fresh lime juice with sparkling soda and a hint of organic cane sugar.',
    priceUsd: 2.5,
    priceKhr: 10000,
    image: 'https://picsum.photos/seed/lime-soda/400/300',
    category: 'drinks',
    tags: ['Best Seller'],
  },
  {
    id: '2',
    nameEn: 'Khmer Coffee',
    nameKh: 'កាហ្វេខ្មែរ',
    description: 'Traditional dark roasted beans with creamy condensed milk over crushed ice.',
    priceUsd: 2.0,
    priceKhr: 8000,
    image: 'https://picsum.photos/seed/khmer-coffee/400/300',
    category: 'drinks',
  },
  {
    id: '3',
    nameEn: 'Fish Amok',
    nameKh: 'អាម៉ុកត្រី',
    description: 'Classic Khmer steamed fish curry in coconut milk with kroeung herb paste.',
    priceUsd: 6.5,
    priceKhr: 26000,
    image: 'https://picsum.photos/seed/fish-amok/400/300',
    category: 'main-dishes',
    tags: ['Spicy', "Chef's Choice"],
  },
  {
    id: '4',
    nameEn: 'Beef Lok Lak',
    nameKh: 'សាច់គោឡុកឡាក់',
    description: 'Tender beef cubes stir-fried in pepper sauce, served with fresh salad and rice.',
    priceUsd: 5.5,
    priceKhr: 22000,
    image: 'https://picsum.photos/seed/lok-lak/400/300',
    category: 'main-dishes',
  },
  {
    id: '5',
    nameEn: 'Mango Sticky Rice',
    nameKh: 'បាយកូនអំបិលស្វាយ',
    description: 'Sweet mango with coconut sticky rice and roasted mung beans.',
    priceUsd: 3.5,
    priceKhr: 14000,
    image: 'https://picsum.photos/seed/mango-sticky/400/300',
    category: 'desserts',
  },
  {
    id: '6',
    nameEn: 'Banana Fritters',
    nameKh: 'នំចេកបំពង',
    description: 'Golden fried banana fritters drizzled with palm sugar syrup.',
    priceUsd: 2.75,
    priceKhr: 11000,
    image: 'https://picsum.photos/seed/banana-fritters/400/300',
    category: 'desserts',
  },
  {
    id: '7',
    nameEn: 'Spring Rolls',
    nameKh: 'ណែម',
    description: 'Crispy fried rolls with vegetables and glass noodles, served with dip.',
    priceUsd: 3.0,
    priceKhr: 12000,
    image: 'https://picsum.photos/seed/spring-rolls-side/400/300',
    category: 'side-snacks',
  },
]

// ---------- State ----------
const activeCategory = ref('main-dishes')

const filteredItems = computed(() =>
  menuItems.filter((item) => item.category === activeCategory.value)
)

const activeHeading = computed(() => sectionHeadings[activeCategory.value])
const activeConfig = computed(() =>
  categories.find((c) => c.id === activeCategory.value) ?? categories[0]
)

// ---------- Helpers ----------
function tagStyle(tag: string) {
  switch (tag) {
    case 'Best Seller':
      return 'bg-amber-400/90 text-amber-950'
    case 'Spicy':
      return 'bg-red-500/90 text-white'
    case "Chef's Choice":
      return 'bg-sky-500/90 text-white'
    default:
      return 'bg-slate-700/80 text-white'
  }
}

function formatUsd(value: number) {
  return `$${value.toFixed(2)}`
}

function formatKhr(value: number) {
  return `${value.toLocaleString('en-US')} KHR`
}
</script>

<style scoped>
/* Premium Earthy Color Palette */
:host,
* {
  --primary: #1B4332; /* Deep Forest Green */
  --primary-hover: #14352a;
  --primary-light: #E6EDE9;
  --primary-foreground: #ffffff;
}

/* Hide scrollbar for category tabs */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}

.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* Scroll padding for sticky tabs */
.scroll-pl-4 {
  scroll-padding-left: 1rem;
}

/* Simple card hover, no motion animation */
.menu-card:hover {
  box-shadow: 0 10px 25px -5px rgb(0 0 0 / 0.08), 0 8px 10px -6px rgb(0 0 0 / 0.05);
}
</style>