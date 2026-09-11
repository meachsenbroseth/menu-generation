<template>
  <div class="flex h-full gap-6">
    <!-- Sidebar: Categories -->
    <aside class="flex w-64 shrink-0 flex-col gap-4">
      <div class="flex items-center justify-between px-1">
        <h2 class="text-sm font-semibold">Categories</h2>
        <Badge variant="secondary">{{ totalCategories }} Total</Badge>
      </div>

      <div class="flex flex-col gap-1">
        <!-- All Categories Default Filter -->
        <button
          class="flex items-center gap-2 rounded-md border-l-2 px-3 py-2 text-left text-sm transition-colors"
          :class="
            activeCategory === 'all'
              ? 'border-l-primary bg-accent font-medium text-accent-foreground'
              : 'border-l-transparent text-foreground hover:bg-accent/50'
          "
          @click="activeCategory = 'all'"
        >
          <LayoutGrid class="size-4 shrink-0 text-muted-foreground" />
          <span class="flex-1 truncate">All Categories</span>
          <Badge variant="outline" class="text-xs font-normal text-muted-foreground">
            {{ items.length }} items
          </Badge>
        </button>

        <button
          v-for="cat in categories"
          :key="cat.id"
          class="flex items-center gap-2 rounded-md border-l-2 px-3 py-2 text-left text-sm transition-colors"
          :class="
            activeCategory === cat.id
              ? 'border-l-primary bg-accent font-medium text-accent-foreground'
              : 'border-l-transparent text-foreground hover:bg-accent/50'
          "
          @click="activeCategory = cat.id"
        >
          <GripVertical class="size-4 shrink-0 text-muted-foreground" />
          <span class="flex-1 truncate">{{ cat.name }}</span>
          <Badge variant="outline" class="text-xs font-normal text-muted-foreground">
            {{ itemCountByCategory[cat.id] ?? 0 }} items
          </Badge>
        </button>
      </div>

      <div class="mt-auto pt-4">
        <Dialog v-model:open="categoryDialogOpen">
          <DialogTrigger as-child>
            <Button variant="outline" class="w-full justify-center">
              <FolderPlus class="size-4" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add category</DialogTitle>
              <DialogDescription>Create a new category to group your menu items.</DialogDescription>
            </DialogHeader>
            <div class="grid gap-2 py-2">
              <Label for="new-category">Category name</Label>
              <Input
                id="new-category"
                v-model="newCategoryName"
                placeholder="e.g. Soups"
                @keyup.enter="addCategory"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" @click="categoryDialogOpen = false">Cancel</Button>
              <Button @click="addCategory">Add category</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </aside>

    <!-- Main: Items for active category -->
    <section class="flex flex-1 flex-col gap-4 overflow-y-auto pr-2">
      <div class="flex items-start justify-between">
        <div>
          <h1 class="text-2xl font-semibold">{{ activeCategoryData?.name }}</h1>
          <p class="text-sm text-primary">{{ categoryDescriptions[activeCategory] ?? 'Managing items for this category' }}</p>
        </div>
        <Button class="bg-primary text-white hover:bg-primary/90" @click="openAddItem">
          <Plus class="size-4" />
          Add New Item
        </Button>
      </div>

      <div class="flex flex-col gap-3">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          class="flex items-center gap-4 rounded-lg border bg-card p-3"
        >
          <img
            :src="item.image"
            :alt="item.name"
            class="size-16 shrink-0 rounded-md object-cover"
          />

          <div class="min-w-0 flex-1">
            <p class="text-xs text-muted-foreground">Name</p>
            <p class="truncate font-medium text-primary">{{ item.name }}</p>
          </div>

          <div class="w-36 shrink-0">
            <p class="text-xs text-muted-foreground">Price</p>
            <div class="mt-1 flex flex-col gap-1.5">
              <Badge variant="secondary">{{ formatKhr(item.priceKhr) }} KHR</Badge>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-1">
            <Button variant="ghost" size="icon" @click="openEditItem(item)">
              <Pencil class="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              class="text-muted-foreground hover:text-destructive"
              @click="removeItem(item.id)"
            >
              <Trash2 class="size-4" />
            </Button>
            <Button variant="ghost" size="icon" class="cursor-grab text-muted-foreground">
              <GripVertical class="size-4" />
            </Button>
          </div>
        </div>

        <!-- Add new item prompt -->
        <button
          class="flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed py-8 text-center transition-colors hover:border-primary hover:bg-accent/30"
          @click="openAddItem"
        >
          <Utensils class="mb-1 size-5 text-muted-foreground" />
          <p class="text-sm text-primary">Ready to add more flavor?</p>
          <p class="text-sm font-semibold">
            Click here to add a new item
          </p>
        </button>
      </div>
    </section>

    <!-- Add / Edit Item Dialog -->
    <Dialog v-model:open="itemDialogOpen">
      <DialogContent class="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{{ editingItemId ? 'Edit item' : 'Add menu item' }}</DialogTitle>
          <DialogDescription>Fill in the details for this menu item.</DialogDescription>
        </DialogHeader>

        <div class="grid gap-4 py-2">
          <div class="grid gap-2">
            <Label for="item-name">Name</Label>
            <Input id="item-name" v-model="itemForm.name" placeholder="e.g. Lok Lak" />
          </div>

          <div class="grid gap-2">
            <Label for="item-description">Description</Label>
            <Textarea
              id="item-description"
              v-model="itemForm.description"
              placeholder="Short description of the dish"
              rows="3"
            />
          </div>

          <div class="grid gap-2">
            <Label for="item-price-khr">Price (KHR)</Label>
            <Input id="item-price-khr" v-model.number="itemForm.priceKhr" type="number" placeholder="0" />
          </div>

          <!-- File Upload for Image -->
          <div class="grid gap-2">
            <Label>Item Image</Label>
            <div class="flex items-center gap-4">
              <div class="relative size-20 shrink-0 overflow-hidden rounded-md border bg-muted">
                <img v-if="itemForm.image" :src="itemForm.image" alt="Preview" class="size-full object-cover" />
                <div v-else class="flex size-full items-center justify-center text-muted-foreground">
                  <ImageIcon class="size-6" />
                </div>
              </div>
              <Label for="item-image" class="flex h-20 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-sm text-muted-foreground transition-colors hover:bg-accent/50 hover:text-primary">
                <Upload class="size-4" />
                <span>Click to upload image</span>
                <span class="text-xs">(JPG, PNG, WEBP)</span>
                <Input id="item-image" type="file" accept="image/*" class="hidden" @change="handleImageUpload" />
              </Label>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="itemDialogOpen = false">Cancel</Button>
          <Button @click="saveItem">{{ editingItemId ? 'Save changes' : 'Add item' }}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  Utensils,
  FolderPlus,
  Upload,
  Image as ImageIcon,
  LayoutGrid,
} from '@lucide/vue'

interface MenuItem {
  id: string
  name: string
  description: string
  priceKhr: number
  image: string
  category: string
  tags?: string[]
}

interface Category {
  id: string
  name: string
}

// --- Dummy data ---
const categories = ref<Category[]>([
  { id: 'appetizers', name: 'Appetizers' },
  { id: 'main-course', name: 'Main Course' },
  { id: 'desserts', name: 'Desserts' },
  { id: 'drinks', name: 'Drinks' },
  { id: 'wine-list', name: 'Wine List' },
])

const items = ref<MenuItem[]>([
  {
    id: '1',
    name: 'Khmer Spring Rolls',
    description: 'Rice paper rolls with shrimp, herbs, and vermicelli, served with peanut dip',
    priceKhr: 26000,
    image: 'https://picsum.photos/seed/spring-rolls/200/200',
    category: 'appetizers',
    tags: ['Best Seller']
  },
  {
    id: '2',
    name: 'Crispy Fried Calamari',
    description: 'Lightly battered squid rings served with lime-chili dip',
    priceKhr: 32000,
    image: 'https://picsum.photos/seed/calamari/200/200',
    category: 'appetizers',
  },
  {
    id: '3',
    name: 'Lok Lak',
    description: 'Stir-fried beef cubes with pepper sauce, served over rice and salad',
    priceKhr: 30000,
    image: 'https://picsum.photos/seed/lok-lak/200/200',
    category: 'main-course',
    tags: ["Chef's Choice"]
  },
  {
    id: '4',
    name: 'Amok Trey',
    description: 'Steamed fish curry with coconut milk and kroeung, wrapped in banana leaf',
    priceKhr: 34000,
    image: 'https://picsum.photos/seed/amok-trey/200/200',
    category: 'main-course',
  },
  {
    id: '5',
    name: 'Sticky Rice with Mango',
    description: 'Sweet sticky rice served with fresh mango and coconut cream',
    priceKhr: 14000,
    image: 'https://picsum.photos/seed/sticky-rice/200/200',
    category: 'desserts',
  },
  {
    id: '6',
    name: 'Iced Coffee',
    description: 'Cambodian-style coffee with condensed milk over ice',
    priceKhr: 8000,
    image: 'https://picsum.photos/seed/iced-coffee/200/200',
    category: 'drinks',
  },
])

const activeCategory = ref<string>('all')

const activeCategoryData = computed(() => {
  if (activeCategory.value === 'all') return { id: 'all', name: 'All Items' }
  return categories.value.find((c) => c.id === activeCategory.value) ?? categories.value[0]
})

const itemCountByCategory = computed<Record<string, number>>(() => {
  const counts: Record<string, number> = {}
  for (const cat of categories.value) {
    counts[cat.id] = items.value.filter((i) => i.category === cat.id).length
  }
  return counts
})

const totalCategories = computed(() => categories.value.length)

const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return items.value
  return items.value.filter((i) => i.category === activeCategory.value)
})

const categoryDescriptions: Record<string, string> = {
  all: 'Managing all items across the entire menu',
  appetizers: 'Managing items for the starting course of the menu',
  'main-course': 'Managing items for the main course of the menu',
  desserts: 'Managing items for the sweet finish of the menu',
  drinks: 'Managing items for beverages, hot and cold',
  'wine-list': 'Managing items for the wine selection',
}

// --- Helper Functions ---
const formatKhr = (value: number) => value.toLocaleString('en-US')

// --- Add / Edit Item dialog ---
const itemDialogOpen = ref(false)
const editingItemId = ref<string | null>(null)

const emptyItemForm = (): Omit<MenuItem, 'id'> => ({
  name: '',
  description: '',
  priceKhr: 0,
  image: '',
  category: activeCategory.value === 'all' ? '' : activeCategory.value,
  tags: []
})

const itemForm = ref<Omit<MenuItem, 'id'>>(emptyItemForm())

function openAddItem() {
  editingItemId.value = null
  itemForm.value = emptyItemForm()
  itemDialogOpen.value = true
}

function openEditItem(item: MenuItem) {
  editingItemId.value = item.id
  itemForm.value = { ...item }
  itemDialogOpen.value = true
}

function handleImageUpload(event: Event) {
  const target = event.target as HTMLInputElement
  if (target.files && target.files[0]) {
    const file = target.files[0]
    
    // Clean up previous blob URL to avoid memory leaks
    if (itemForm.value.image && itemForm.value.image.startsWith('blob:')) {
      URL.revokeObjectURL(itemForm.value.image)
    }
    
    // Create a local URL for the uploaded file
    itemForm.value.image = URL.createObjectURL(file)
  }
}

function saveItem() {
  if (!itemForm.value.name.trim() || !itemForm.value.priceKhr) return

  // Default to currently selected category if adding from a specific category, or first category if on 'all'
  if (!itemForm.value.category) {
    itemForm.value.category = categories.value[0].id
  }

  if (editingItemId.value) {
    const idx = items.value.findIndex((i) => i.id === editingItemId.value)
    if (idx !== -1) items.value[idx] = { id: editingItemId.value, ...itemForm.value }
  } else {
    items.value.push({ id: crypto.randomUUID(), ...itemForm.value })
  }

  itemDialogOpen.value = false
}

function removeItem(id: string) {
  items.value = items.value.filter((i) => i.id !== id)
}

// --- Add Category dialog ---
const categoryDialogOpen = ref(false)
const newCategoryName = ref('')

function addCategory() {
  const trimmed = newCategoryName.value.trim()
  if (!trimmed) return
  const id = trimmed.toLowerCase().replace(/\s+/g, '-')
  if (categories.value.some((c) => c.id === id)) return
  categories.value.push({ id, name: trimmed })
  newCategoryName.value = ''
  categoryDialogOpen.value = false
  activeCategory.value = id
}
</script>