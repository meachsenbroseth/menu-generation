<template>
  <div class="flex h-full gap-6">
    <!-- Sidebar: Categories -->
    <aside class="flex w-64 shrink-0 flex-col gap-4">
      <div class="flex items-center justify-between px-1">
        <h2 class="text-sm font-semibold">Categories</h2>
        <Badge variant="secondary">{{ totalCategories }} Total</Badge>
      </div>

      <!-- Skeleton loading for categories -->
      <div v-if="isLoading" class="flex flex-col gap-2">
        <Skeleton class="h-10 w-full rounded-md" />
        <Skeleton class="h-10 w-full rounded-md" />
        <Skeleton class="h-10 w-full rounded-md" />
        <Skeleton class="h-10 w-full rounded-md" />
      </div>

      <div v-else class="flex flex-col gap-1">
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

        <p v-if="categories.length === 0" class="px-2 py-4 text-center text-xs text-muted-foreground">
          No categories yet. Click below to add one.
        </p>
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
                :disabled="isSavingCategory"
                @keyup.enter="addCategory"
              />
              <p v-if="categoryNameError" class="text-xs text-destructive">
                {{ categoryNameError }}
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" :disabled="isSavingCategory" @click="categoryDialogOpen = false">
                Cancel
              </Button>
              <Button
                :disabled="isSavingCategory || !newCategoryName.trim() || !!categoryNameError"
                @click="addCategory"
              >
                {{ isSavingCategory ? 'Adding...' : 'Add category' }}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </aside>

    <!-- Main: Items for active category -->
    <section class="flex flex-1 flex-col gap-4 overflow-y-auto pr-2">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold">{{ activeCategoryData?.name }}</h1>
          <p class="text-sm text-primary">
            {{ categoryDescriptions[activeCategory] ?? 'Managing items for this category' }}
          </p>
        </div>
        <div class="flex items-center gap-3 shrink-0">
          <Badge
            variant="secondary"
            class="text-xs font-normal"
            :class="{ 'text-destructive border-destructive/30': isAtItemLimit }"
          >
            <template v-if="maxMenuItems === null">
              {{ items.length }} items (No plan)
            </template>
            <template v-else-if="maxMenuItems === -1">
              {{ items.length }}/∞ menu items used
            </template>
            <template v-else>
              {{ items.length }}/{{ maxMenuItems }} menu items used
            </template>
          </Badge>
          <Button
            class="bg-primary text-white hover:bg-primary/90"
            :disabled="isAtItemLimit"
            @click="openAddItem"
          >
            <Plus class="size-4" />
            Add New Item
          </Button>
        </div>
      </div>

      <!-- Plan limit banner when limit reached -->
      <div
        v-if="isAtItemLimit"
        class="flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-700 dark:text-amber-400"
      >
        <AlertCircle class="size-4 shrink-0" />
        <span>{{ itemLimitMessage }}</span>
      </div>

      <!-- Skeleton loading for items -->
      <div v-if="isLoading" class="flex flex-col gap-3">
        <div v-for="i in 4" :key="i" class="flex items-center gap-4 rounded-lg border bg-card p-3">
          <Skeleton class="size-16 shrink-0 rounded-md" />
          <div class="min-w-0 flex-1 space-y-2">
            <Skeleton class="h-3 w-16" />
            <Skeleton class="h-5 w-48" />
          </div>
          <div class="w-36 shrink-0 space-y-2">
            <Skeleton class="h-3 w-12" />
            <Skeleton class="h-6 w-28 rounded-full" />
          </div>
          <div class="flex shrink-0 items-center gap-1">
            <Skeleton class="size-8 rounded-md" />
            <Skeleton class="size-8 rounded-md" />
            <Skeleton class="size-8 rounded-md" />
          </div>
        </div>
      </div>

      <div v-else class="flex flex-col gap-3">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          class="flex items-center gap-4 rounded-lg border bg-card p-3"
        >
          <img
            v-if="item.image"
            :src="item.image"
            :alt="item.name"
            class="size-16 shrink-0 rounded-md object-cover"
          />
          <div
            v-else
            class="flex size-16 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground"
          >
            <ImageIcon class="size-6" />
          </div>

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
            
            <!-- Delete Confirmation via AlertDialog -->
            <AlertDialog>
              <AlertDialogTrigger as-child>
                <Button
                  variant="ghost"
                  size="icon"
                  class="text-muted-foreground hover:text-destructive"
                  title="Delete item"
                >
                  <Trash2 class="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete "{{ item.name }}"?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Delete '{{ item.name }}'? This can't be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    @click="removeItem(item.id)"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Button variant="ghost" size="icon" class="cursor-grab text-muted-foreground">
              <GripVertical class="size-4" />
            </Button>
          </div>
        </div>

        <!-- Add new item prompt -->
        <button
          class="flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed py-8 text-center transition-colors"
          :class="
            isAtItemLimit
              ? 'cursor-not-allowed opacity-60 border-muted bg-muted/20'
              : 'hover:border-primary hover:bg-accent/30'
          "
          :disabled="isAtItemLimit"
          @click="openAddItem"
        >
          <Utensils class="mb-1 size-5 text-muted-foreground" />
          <p class="text-sm" :class="isAtItemLimit ? 'text-muted-foreground' : 'text-primary'">
            {{ isAtItemLimit ? 'Plan limit reached' : 'Ready to add more flavor?' }}
          </p>
          <p class="text-sm font-semibold text-muted-foreground">
            {{ isAtItemLimit ? itemLimitMessage : 'Click here to add a new item' }}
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
            <Input
              id="item-name"
              v-model="itemForm.name"
              placeholder="e.g. Lok Lak"
              @blur="itemTouched.name = true"
            />
            <p v-if="(itemTouched.name || itemSubmitted) && nameError" class="text-xs text-destructive">
              {{ nameError }}
            </p>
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

          <div v-if="categories.length > 0" class="grid gap-2">
            <Label for="item-category">Category</Label>
            <Select
              v-model="itemForm.category"
              @update:model-value="itemTouched.category = true"
            >
              <SelectTrigger id="item-category">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="cat in categories" :key="cat.id" :value="cat.id">
                  {{ cat.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="(itemTouched.category || itemSubmitted) && categoryError" class="text-xs text-destructive">
              {{ categoryError }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="item-price-khr">Price (KHR)</Label>
            <Input
              id="item-price-khr"
              v-model.number="itemForm.priceKhr"
              type="number"
              placeholder="0"
              @blur="itemTouched.priceKhr = true"
            />
            <p v-if="(itemTouched.priceKhr || itemSubmitted) && priceError" class="text-xs text-destructive">
              {{ priceError }}
            </p>
          </div>

          <!-- File Upload for Image -->
          <div class="grid gap-2">
            <Label>Item Image</Label>
            <div class="flex items-center gap-4">
              <div class="relative size-20 shrink-0 overflow-hidden rounded-md border bg-muted">
                <div v-if="isUploadingImage" class="flex size-full items-center justify-center bg-muted">
                  <Loader2 class="size-6 animate-spin text-muted-foreground" />
                </div>
                <img v-else-if="itemForm.image" :src="itemForm.image" alt="Preview" class="size-full object-cover" />
                <div v-else class="flex size-full items-center justify-center text-muted-foreground">
                  <ImageIcon class="size-6" />
                </div>
              </div>
              <div
                class="flex h-20 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-sm text-muted-foreground transition-colors hover:bg-accent/50 hover:text-primary"
                :class="{ 'opacity-60 pointer-events-none': isUploadingImage }"
                @click="triggerImageUpload"
              >
                <Loader2 v-if="isUploadingImage" class="size-4 animate-spin" />
                <Upload v-else class="size-4" />
                <span>{{ isUploadingImage ? 'Uploading image...' : itemForm.image ? 'Change image' : 'Click to upload image' }}</span>
                <span class="text-xs">(JPG, PNG, WEBP — Max 2MB)</span>
              </div>
              <input
                ref="fileInputRef"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="hidden"
                @change="handleImageUpload"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" :disabled="isSavingItem || isUploadingImage" @click="itemDialogOpen = false">
            Cancel
          </Button>
          <Button :disabled="!canSubmitItem" @click="saveItem">
            {{ isSavingItem ? 'Saving...' : editingItemId ? 'Save changes' : 'Add item' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { toast } from 'vue-sonner'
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  Utensils,
  FolderPlus,
  Upload,
  Loader2,
  Image as ImageIcon,
  LayoutGrid,
  AlertCircle,
} from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'
import type { Category, MenuItem } from '@/types/menu'
import {
  fetchCategories,
  createCategory,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '@/api/menu'
import { uploadImage } from '@/api/upload'

const authStore = useAuthStore()
const maxMenuItems = computed<number | null>(() => authStore.user?.plan?.maxMenuItems ?? null)
const isAtItemLimit = computed(() => {
  if (maxMenuItems.value === null) return true
  if (maxMenuItems.value === -1) return false
  return items.value.length >= maxMenuItems.value
})
const itemLimitMessage = computed(() => {
  if (maxMenuItems.value === null) {
    return 'No active plan found for your account. Please contact support to assign a plan.'
  }
  const planName = authStore.user?.plan?.name ?? 'Current Plan'
  return `Menu item limit reached for your plan (${planName}: ${maxMenuItems.value}). Upgrade to add more.`
})

const categories = ref<Category[]>([])
const items = ref<MenuItem[]>([])
const isLoading = ref(true)
const isSavingCategory = ref(false)
const isSavingItem = ref(false)
const isUploadingImage = ref(false)

const activeCategory = ref<string>('all')

const activeCategoryData = computed(() => {
  if (activeCategory.value === 'all') return { id: 'all', name: 'All Items' }
  return categories.value.find((c) => c.id === activeCategory.value) ?? { id: '', name: 'Menu Items' }
})

const itemCountByCategory = computed<Record<string, number>>(() => {
  const counts: Record<string, number> = {}
  for (const cat of categories.value) {
    counts[cat.id] = items.value.filter(
      (i) => i.category === cat.id || i.categoryId === cat.id,
    ).length
  }
  return counts
})

const totalCategories = computed(() => categories.value.length)

const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return items.value
  return items.value.filter(
    (i) => i.category === activeCategory.value || i.categoryId === activeCategory.value,
  )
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
const formatKhr = (value: number) => (value || 0).toLocaleString('en-US')

async function loadMenu() {
  isLoading.value = true
  try {
    const [data] = await Promise.all([
      fetchCategories(),
      authStore.fetchMe(true),
    ])
    categories.value = data
    items.value = data.flatMap((cat) => cat.items || [])
  } catch (err: any) {
    const message = err?.response?.data?.message || 'Failed to load menu'
    toast.error(message)
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadMenu()
})

// --- Add / Edit Item dialog ---
const itemDialogOpen = ref(false)
const editingItemId = ref<string | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)

interface ItemFormData {
  name: string
  description: string
  priceKhr: number | ''
  image: string
  imagePublicId?: string
  category: string
  tags?: string[]
}

const emptyItemForm = (): ItemFormData => ({
  name: '',
  description: '',
  priceKhr: '',
  image: '',
  imagePublicId: '',
  category: activeCategory.value === 'all' ? '' : activeCategory.value,
  tags: [],
})

const itemForm = ref<ItemFormData>(emptyItemForm())

const itemTouched = reactive({
  name: false,
  priceKhr: false,
  category: false,
})
const itemSubmitted = ref(false)

const nameError = computed(() => {
  if (!itemForm.value.name.trim()) {
    return 'Name is required.'
  }
  return ''
})

const priceError = computed(() => {
  const val = itemForm.value.priceKhr
  if (val === '' || val === null || val === undefined) {
    return 'Enter a valid price greater than 0.'
  }
  const num = Number(val)
  if (isNaN(num) || num <= 0) {
    return 'Enter a valid price greater than 0.'
  }
  return ''
})

const categoryError = computed(() => {
  if (categories.value.length > 0 && !itemForm.value.category) {
    return 'Please choose a category.'
  }
  return ''
})

const hasItemErrors = computed(() => {
  return Boolean(nameError.value || priceError.value || categoryError.value)
})

const isAnyItemFieldTouched = computed(() => {
  return itemTouched.name || itemTouched.priceKhr || itemTouched.category
})

const canSubmitItem = computed(() => {
  if (isSavingItem.value || isUploadingImage.value) return false
  if (hasItemErrors.value && (isAnyItemFieldTouched.value || itemSubmitted.value)) {
    return false
  }
  return true
})

function resetItemValidation() {
  itemTouched.name = false
  itemTouched.priceKhr = false
  itemTouched.category = false
  itemSubmitted.value = false
}

watch(itemDialogOpen, (open) => {
  if (!open) {
    resetItemValidation()
  }
})

function triggerImageUpload() {
  if (!isUploadingImage.value) {
    fileInputRef.value?.click()
  }
}

function openAddItem() {
  if (isAtItemLimit.value) {
    toast.error(itemLimitMessage.value)
    return
  }
  editingItemId.value = null
  isUploadingImage.value = false
  resetItemValidation()
  itemForm.value = emptyItemForm()
  itemDialogOpen.value = true
}

function openEditItem(item: MenuItem) {
  editingItemId.value = item.id
  isUploadingImage.value = false
  resetItemValidation()
  itemForm.value = {
    name: item.name,
    description: item.description ?? '',
    priceKhr: item.priceKhr,
    image: item.image || item.imageUrl || '',
    imagePublicId: '',
    category: item.categoryId || item.category,
    tags: item.tags ?? [],
  }
  itemDialogOpen.value = true
}

async function handleImageUpload(event: Event) {
  const target = event.target as HTMLInputElement
  if (!target.files || !target.files[0]) return

  const file = target.files[0]
  if (file.size > 2 * 1024 * 1024) {
    toast.error('File size exceeds 2MB limit')
    target.value = ''
    return
  }

  const allowed = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowed.includes(file.type)) {
    toast.error('Only JPG, PNG, and WEBP images are allowed')
    target.value = ''
    return
  }

  if (isUploadingImage.value) return
  isUploadingImage.value = true

  try {
    const res = await uploadImage(file, 'menu-items')
    itemForm.value.image = res.url
    itemForm.value.imagePublicId = res.publicId
    toast.success('Image uploaded successfully')
  } catch (err: any) {
    const msg = err?.response?.data?.message || 'Failed to upload image'
    toast.error(msg)
  } finally {
    isUploadingImage.value = false
    if (target) {
      target.value = ''
    }
  }
}

async function saveItem() {
  if (categories.value.length === 0) {
    toast.error('Please add a category first before creating menu items')
    return
  }

  itemSubmitted.value = true

  if (hasItemErrors.value) {
    return
  }

  const priceKhr = Number(itemForm.value.priceKhr)
  const trimmedName = itemForm.value.name.trim()

  isSavingItem.value = true
  try {
    if (editingItemId.value) {
      const updated = await updateMenuItem(editingItemId.value, {
        name: trimmedName,
        description: itemForm.value.description,
        priceKhr,
        categoryId: itemForm.value.category,
        imageUrl: itemForm.value.image,
      })
      const idx = items.value.findIndex((i) => i.id === editingItemId.value)
      if (idx !== -1) {
        items.value[idx] = updated
      }
      toast.success(`Updated "${updated.name}"`)
    } else {
      const created = await createMenuItem({
        name: trimmedName,
        description: itemForm.value.description,
        priceKhr,
        categoryId: itemForm.value.category,
        imageUrl: itemForm.value.image,
      })
      items.value.push(created)
      toast.success(`Added "${created.name}"`)
    }
    itemDialogOpen.value = false
  } catch (err: any) {
    const message = err?.response?.data?.message || 'Failed to save menu item'
    toast.error(message)
  } finally {
    isSavingItem.value = false
  }
}

async function removeItem(id: string) {
  const item = items.value.find((i) => i.id === id)
  const itemName = item ? item.name : 'Item'

  try {
    await deleteMenuItem(id)
    items.value = items.value.filter((i) => i.id !== id)
    toast.success(`Deleted "${itemName}"`)
  } catch (err: any) {
    const message = err?.response?.data?.message || 'Failed to delete menu item'
    toast.error(message)
  }
}

// --- Add Category dialog ---
const categoryDialogOpen = ref(false)
const newCategoryName = ref('')

const categoryNameError = computed(() => {
  const trimmed = newCategoryName.value.trim().toLowerCase()
  if (!trimmed) return ''
  const isDuplicate = categories.value.some(
    (c) => c.name.trim().toLowerCase() === trimmed,
  )
  if (isDuplicate) {
    return 'A category with this name already exists.'
  }
  return ''
})

watch(categoryDialogOpen, (open) => {
  if (!open) {
    newCategoryName.value = ''
  }
})

async function addCategory() {
  const trimmed = newCategoryName.value.trim()
  if (!trimmed || categoryNameError.value) return

  isSavingCategory.value = true
  try {
    const created = await createCategory({ name: trimmed })
    categories.value.push(created)
    newCategoryName.value = ''
    categoryDialogOpen.value = false
    activeCategory.value = created.id
    toast.success(`Category "${created.name}" created`)
  } catch (err: any) {
    const message = err?.response?.data?.message || 'Failed to create category'
    toast.error(message)
  } finally {
    isSavingCategory.value = false
  }
}
</script>