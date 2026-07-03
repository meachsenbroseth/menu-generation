<template>
  <div class="min-h-screen bg-gradient-to-b from-[#faf8f5] to-[#f0ece6] pb-8">
    <!-- Restaurant banner -->
    <div class="relative w-full h-48 xs:h-56 md:h-64 overflow-hidden">
      <img :src="restaurant.bannerImage" :alt="restaurant.name" class="size-full object-cover" />
      <!-- Gradient scrim for text legibility -->
      <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10"></div>
      <!-- Primary color wash -->
      <div class="absolute inset-0 bg-gradient-to-br from-[var(--primary)]/25 via-transparent to-transparent"></div>

      <!-- Restaurant identity -->
      <div class="absolute inset-x-0 bottom-0 px-4 pb-4 flex items-end gap-3">
        <div
          class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--primary-hover)] text-white shadow-lg ring-2 ring-white/30">
          <MapPin class="size-5" />
        </div>
        <div class="min-w-0 flex-1">
          <h1 class="truncate text-xl xs:text-2xl font-extrabold leading-tight tracking-tight text-white drop-shadow-sm">
            {{ restaurant.name }}
          </h1>
          <p class="truncate text-[0.7rem] font-medium text-white/80 uppercase tracking-wide flex items-center gap-1">
            <span class="inline-block size-1.5 rounded-full bg-[#c8f0c2]"></span>
            {{ restaurant.tagline }}
          </p>
        </div>
      </div>
    </div>

    <!-- Category tabs -->
    <div class="sticky top-0 z-20 flex gap-4 xs:gap-6 overflow-x-auto border-b border-[#e8e0d6] px-4 no-scrollbar bg-white/90 backdrop-blur-md shadow-sm">
      <button v-for="cat in categories" :key="cat.id"
        class="category-tab flex shrink-0 items-center gap-1.5 py-3 text-xs xs:text-sm font-medium transition-colors relative focus:outline-none"
        :class="activeCategory === cat.id
            ? 'text-[var(--primary)] active'
            : 'text-[#8a7e6e] hover:text-[#3d352a]'
          " @click="activeCategory = cat.id">
        <component :is="cat.icon" class="size-4 transition-transform"
          :class="activeCategory === cat.id ? 'scale-110' : cat.accent" />
        {{ cat.label }}
        <span v-if="activeCategory === cat.id" class="active-dot"></span>
      </button>
    </div>

    <!-- Section heading -->
    <div class="px-4 py-6">
      <div class="flex items-center gap-2 mb-4">
        <component :is="activeConfig.icon" class="size-5 text-[var(--primary)]" />
        <h2 class="text-xl font-bold tracking-tight">
          {{ activeHeading.title }}
          <span class="font-normal text-[#9b8b78] text-base">/ {{ activeHeading.titleKh }}</span>
        </h2>
      </div>

      <!-- Responsive grid -->
      <TransitionGroup name="fade-scale" tag="div"
        class="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <div v-for="item in filteredItems" :key="item.id"
          class="menu-card group bg-white rounded-2xl border border-[#e8e0d6] shadow-sm hover:shadow-2xl hover:ring-2 hover:ring-[var(--primary)]/20 transition-all duration-200 overflow-hidden flex flex-col">
          <!-- Image -->
          <div class="relative overflow-hidden bg-[#ece5db] aspect-[4/3]">
            <img :src="item.image" :alt="item.nameEn"
              class="size-full object-cover transition-transform duration-300 group-hover:scale-105" />

            <!-- Category ribbon (top-left) -->
            <div
              class="absolute top-2 left-2 bg-[var(--primary)]/90 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
              <component :is="activeConfig.icon" class="size-3" />
              {{ activeConfig.label }}
            </div>

            <!-- Price pill (glassmorphism) -->
            <div
              class="absolute bottom-2 right-2 bg-[var(--primary)]/90 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-md">
              <span>{{ formatUsd(item.priceUsd) }}</span>
              <span class="text-[10px] opacity-80">·</span>
              <span class="text-[10px] font-normal opacity-90">{{ formatKhrShort(item.priceKhr) }}</span>
            </div>
          </div>

          <!-- Content -->
          <div class="flex flex-col flex-1 p-4 gap-1.5">
            <div class="flex items-start justify-between">
              <div class="min-w-0 flex-1">
                <h3 class="text-sm font-bold leading-tight text-[#1e1b16]">
                  {{ item.nameEn }}
                  <span class="font-normal text-[#9b8b78] text-xs">/ {{ item.nameKh }}</span>
                </h3>
              </div>
            </div>

            <p class="text-xs text-[#6b5f4e] leading-relaxed line-clamp-2">{{ item.description }}</p>

            <!-- Tags -->
            <div v-if="item.tags?.length" class="mt-1 flex flex-wrap gap-1.5">
              <Badge v-for="tag in item.tags" :key="tag" variant="outline" :class="tagVariant(tag)"
                class="text-[10px] font-medium px-2 py-0.5 rounded-full">
                {{ tag }}
              </Badge>
            </div>

            <!-- Price -->
            <div
              class="mt-2 flex items-center justify-between text-[10px] text-[#9b8b78] border-t border-[#f0ece6] pt-2">
              <span class="font-medium text-[var(--primary)]">{{ formatUsd(item.priceUsd) }}</span>
              <span>{{ formatKhr(item.priceKhr) }}</span>
            </div>
          </div>
        </div>
      </TransitionGroup>

      <!-- Empty state -->
      <p v-if="!filteredItems.length" class="text-center text-[#9b8b78] py-10">
        No items in this category yet.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Badge } from '@/components/ui/badge'
import {
  Search,
  MapPin,
  Wine,
  Utensils,
  IceCreamCone,
  Cookie,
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
  accent: string // tailwind text color, used for inactive icon tint
}

// ---------- Dummy Data ----------
const restaurant = {
  name: 'MenuGen Bistro',
  tagline: 'Modern Khmer Fusion',
  bannerImage: 'https://picsum.photos/seed/menugen-banner/1200/500',
}

const categories: CategoryConfig[] = [
  { id: 'drinks', label: 'Drinks', labelKh: '', icon: Wine, accent: 'text-orange-400' },
  { id: 'main-dishes', label: 'Main Dishes', labelKh: '', icon: Utensils, accent: 'text-amber-500' },
  { id: 'desserts', label: 'Desserts', labelKh: '', icon: IceCreamCone, accent: 'text-pink-400' },
  { id: 'side-snacks', label: 'Side Snacks', labelKh: '', icon: Cookie, accent: 'text-lime-500' },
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
const activeCategory = ref('desserts')

const filteredItems = computed(() =>
  menuItems.filter((item) => item.category === activeCategory.value)
)

const activeHeading = computed(() => sectionHeadings[activeCategory.value])
const activeConfig = computed(() =>
  categories.find((c) => c.id === activeCategory.value) ?? categories[0]
)

// ---------- Helpers ----------
function tagVariant(tag: string) {
  switch (tag) {
    case 'Best Seller':
      return 'bg-[var(--primary-light)] text-[var(--primary)] border-[var(--primary)]/30'
    case 'Spicy':
      return 'bg-red-50 text-red-700 border-red-200'
    case "Chef's Choice":
      return 'bg-blue-50 text-blue-700 border-blue-200'
    default:
      return 'bg-gray-50 text-gray-600 border-gray-200'
  }
}

function formatUsd(value: number) {
  return `$${value.toFixed(2)}`
}

function formatKhr(value: number) {
  return `${value.toLocaleString('en-US')} KHR`
}

function formatKhrShort(value: number) {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(0)}k`
  }
  return `${value}`
}
</script>

<style scoped>
:host,
* {
  --primary: #0a400c;
  --primary-hover: #082f09;
  --primary-light: #e8f0e6;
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

/* Category tab active underline */
.category-tab::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 100%;
  height: 2.5px;
  background: var(--primary);
  border-radius: 4px;
  transform: scaleX(0);
  transition: transform 0.2s ease;
}

.category-tab.active::after {
  transform: scaleX(1);
}

.category-tab:hover::after {
  transform: scaleX(0.5);
  background: var(--primary);
}


/* Card hover lift */
.menu-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.menu-card:hover {
  transform: translateY(-4px);
}

.menu-card:hover img {
  transform: scale(1.03);
}

/* Card entrance animation (category switch) */
.fade-scale-enter-active {
  transition: opacity 0.35s ease, transform 0.35s ease;
}

.fade-scale-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
  position: absolute;
}

.fade-scale-enter-from {
  opacity: 0;
  transform: translateY(8px) scale(0.97);
}

.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.97);
}

.fade-scale-move {
  transition: transform 0.3s ease;
}

/* Respect reduced motion */
@media (prefers-reduced-motion: reduce) {
  .fade-scale-enter-active,
  .fade-scale-leave-active,
  .fade-scale-move,
  .active-dot,
  .menu-card,
  .menu-card img {
    animation: none !important;
    transition: none !important;
  }
}

/* Extra small breakpoint helper (Tailwind doesn't ship xs by default) */
@media (max-width: 359px) {
  .category-tab {
    gap: 0.25rem;
    font-size: 0.7rem;
  }
}
</style>