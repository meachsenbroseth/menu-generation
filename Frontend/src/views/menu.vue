<template>
  <div class="flex h-full gap-6">
    <!-- Sidebar: Categories -->
    <aside class="flex w-64 shrink-0 flex-col gap-4">
      <div class="flex items-center justify-between px-1">
        <h2 class="text-sm font-semibold">{{ $t('menu.categories') }}</h2>
        <Badge variant="secondary">{{ totalCategories }}</Badge>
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
          <span class="flex-1 truncate">{{ $t('menu.allCategories') }}</span>
          <Badge variant="outline" class="text-xs font-normal text-muted-foreground">
            {{ $t('menu.itemsCount', { count: items.length }) }}
          </Badge>
        </button>

        <div
          v-for="cat in categories"
          :key="cat.id"
          class="group flex items-center gap-1 rounded-md border-l-2 pr-1 text-sm transition-colors"
          :draggable="!isReorderingCategories"
          :class="
            activeCategory === cat.id
              ? 'border-l-primary bg-accent font-medium text-accent-foreground'
              : 'border-l-transparent text-foreground hover:bg-accent/50'
          "
          @dragstart="startCategoryDrag($event, cat.id)"
          @dragover.prevent
          @drop.prevent="dropCategory(cat.id)"
          @dragend="draggingCategoryId = null"
        >
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left"
            @click="activeCategory = cat.id"
          >
            <GripVertical class="size-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden="true" />
            <span class="flex-1 truncate">{{ categoryDisplayName(cat) }}</span>
            <Badge variant="outline" class="text-xs font-normal text-muted-foreground">
              {{ $t('menu.itemsCount', { count: itemCountByCategory[cat.id] ?? 0 }) }}
            </Badge>
          </button>
          <div class="flex shrink-0 items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              class="size-7 opacity-100 [@media(hover:hover)]:opacity-0 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
              :aria-label="$t('menu.moveCategoryUp', { name: categoryDisplayName(cat) })"
              :disabled="isReorderingCategories || categories[0]?.id === cat.id"
              @click="moveCategory(cat.id, -1)"
            >
              <ChevronUp class="size-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              class="size-7 opacity-100 [@media(hover:hover)]:opacity-0 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
              :aria-label="$t('menu.moveCategoryDown', { name: categoryDisplayName(cat) })"
              :disabled="isReorderingCategories || categories[categories.length - 1]?.id === cat.id"
              @click="moveCategory(cat.id, 1)"
            >
              <ChevronDown class="size-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              class="size-7 opacity-100 [@media(hover:hover)]:opacity-0 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
              :aria-label="$t('menu.editCategoryAria', { name: categoryDisplayName(cat) })"
              :disabled="isReorderingCategories"
              @click="openEditCategory(cat)"
            >
              <Pencil class="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <p v-if="categories.length === 0" class="px-2 py-4 text-center text-xs text-muted-foreground">
          {{ $t('menu.noCategories') }}
        </p>
      </div>

      <div class="mt-auto space-y-2 pt-4">
        <Button
          variant="outline"
          class="w-full justify-center"
          :disabled="isLoading"
          @click="tagManagerOpen = true"
        >
          <Tags class="size-4" />
          {{ $t('menu.manageTags') }}
          <Badge v-if="tags.length" variant="secondary" class="ml-auto text-[10px]">
            {{ tags.length }}
          </Badge>
        </Button>

        <Button variant="outline" class="w-full justify-center" @click="openAddCategory">
          <FolderPlus class="size-4" />
          {{ $t('menu.addCategory') }}
        </Button>
      </div>
    </aside>

    <!-- Main: Items for active category -->
    <section class="flex flex-1 flex-col gap-4 overflow-y-auto pr-2">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold">{{ activeCategoryData?.name }}</h1>
          <p class="text-sm text-primary">
            {{ categoryDescriptions[activeCategory] ?? $t('menu.managingItems') }}
          </p>
        </div>
        <div class="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <Select v-model="stockFilter">
            <SelectTrigger class="h-9 w-[160px]" :aria-label="$t('menu.stockFilter')">
              <Package class="size-3.5 shrink-0 text-muted-foreground" />
              <SelectValue :placeholder="$t('menu.allStock')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ $t('menu.allStock') }}</SelectItem>
              <SelectItem value="in">{{ $t('menu.inStockOnly') }}</SelectItem>
              <SelectItem value="out">{{ $t('menu.outOfStockOnly') }}</SelectItem>
            </SelectContent>
          </Select>

          <Select v-if="tags.length > 0" v-model="activeTag">
            <SelectTrigger class="h-9 w-[180px]" :aria-label="$t('menu.tagFilter')">
              <TagIcon class="size-3.5 shrink-0 text-muted-foreground" />
              <SelectValue :placeholder="$t('menu.allTags')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ $t('menu.allTags') }}</SelectItem>
              <SelectItem v-for="tag in tags" :key="tag.id" :value="tag.id">
                {{ tag.name }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Badge
            variant="secondary"
            class="text-xs font-normal"
            :class="{ 'text-destructive border-destructive/30': isAtItemLimit }"
          >
            <template v-if="maxMenuItems === null">
              {{ $t('menu.itemsNoPlan', { count: items.length }) }}
            </template>
            <template v-else-if="maxMenuItems === -1">
              {{ $t('menu.itemsUsed', { count: items.length, max: '∞' }) }}
            </template>
            <template v-else>
              {{ $t('menu.itemsUsed', { count: items.length, max: maxMenuItems }) }}
            </template>
          </Badge>
          <Button
            class="bg-primary text-white hover:bg-primary/90"
            :disabled="isAtItemLimit"
            @click="openAddItem"
          >
            <Plus class="size-4" />
            {{ $t('menu.addItem') }}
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
          v-memo="[
            item.id,
            item.name,
            item.priceKhr,
            item.image,
            item.categoryId,
            item.inStock,
            stockUpdating[item.id],
            locale,
            item.tags,
          ]"
          class="rounded-lg border bg-card p-3 transition-colors"
          :class="{ 'border-dashed bg-muted/20': !item.inStock }"
        >
          <!-- Stock toggle row -->
          <div class="mb-3 flex items-center justify-between gap-2 border-b border-border/50 pb-2">
            <div class="flex items-center gap-2">
              <Switch
                :model-value="item.inStock"
                :disabled="!!stockUpdating[item.id]"
                :class="
                  item.inStock
                    ? 'data-[state=checked]:bg-[#0A400C]'
                    : 'data-[state=unchecked]:bg-red-700/70'
                "
                :aria-label="item.inStock ? $t('menu.markOutOfStock') : $t('menu.markInStock')"
                @update:model-value="setStock(item, $event)"
                @click.stop
              />
              <span
                class="text-xs font-semibold"
                :class="item.inStock ? 'text-[#0A400C] dark:text-emerald-400' : 'text-red-700 dark:text-red-400'"
              >
                {{ item.inStock ? $t('menu.inStock') : $t('menu.outOfStock') }}
              </span>
              <Loader2
                v-if="stockUpdating[item.id]"
                class="size-3 animate-spin text-muted-foreground"
              />
            </div>
            <Badge
              variant="secondary"
              class="text-[10px] font-semibold"
              :class="
                item.inStock
                  ? 'border-transparent bg-[#0A400C] text-white'
                  : 'border-transparent bg-red-700/80 text-white'
              "
            >
              {{ item.inStock ? $t('menu.inStock') : $t('menu.outOfStock') }}
            </Badge>
          </div>

          <div class="flex items-center gap-4">
            <img
              v-if="item.image"
              :src="item.image"
              :alt="item.name"
              class="size-16 shrink-0 rounded-md object-cover transition-opacity"
              :class="{ 'opacity-50 grayscale': !item.inStock }"
            />
            <div
              v-else
              class="flex size-16 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground transition-opacity"
              :class="{ 'opacity-50 grayscale': !item.inStock }"
            >
              <ImageIcon class="size-6" />
            </div>

            <div class="min-w-0 flex-1 transition-opacity" :class="{ 'opacity-70': !item.inStock }">
              <p class="text-xs text-muted-foreground">{{ $t('common.name') }}</p>
              <p class="truncate font-medium text-primary">{{ item.name }}</p>
              <div v-if="item.tags?.length" class="mt-1.5 flex flex-wrap gap-1">
                <TagBadge v-for="tag in item.tags" :key="tag.id" :tag="tag" />
              </div>
            </div>

            <div class="w-36 shrink-0 transition-opacity" :class="{ 'opacity-70': !item.inStock }">
              <p class="text-xs text-muted-foreground">{{ $t('common.price') }}</p>
              <div class="mt-1 flex flex-col gap-1.5">
                <Badge variant="secondary">{{ formatKhr(item.priceKhr) }} KHR</Badge>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              <Button variant="ghost" size="icon" @click="openEditItem(item)">
                <Pencil class="size-4" />
              </Button>

              <!-- Delete Confirmation via ConfirmDialog -->
              <ConfirmDialog
                :title="$t('menu.deleteItemTitle', { name: item.name })"
                :description="$t('menu.deleteItemConfirm', { name: item.name })"
                :confirm-text="$t('common.delete')"
                :cancel-text="$t('common.cancel')"
                variant="destructive"
                @confirm="removeItem(item.id)"
              >
                <template #trigger>
                  <Button
                    variant="ghost"
                    size="icon"
                    class="text-muted-foreground hover:text-destructive"
                    :title="$t('common.delete')"
                  >
                    <Trash2 class="size-4" />
                  </Button>
                </template>
              </ConfirmDialog>
            </div>
          </div>
        </div>

        <div
          v-if="filteredItems.length === 0"
          class="rounded-lg border border-dashed bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground"
        >
          {{ $t('menu.noItemsInCategory') }}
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
            {{ isAtItemLimit ? $t('menu.planLimitReached') : $t('menu.readyToAddFlavor') }}
          </p>
          <p class="text-sm font-semibold text-muted-foreground">
            {{ isAtItemLimit ? itemLimitMessage : $t('menu.clickToAddItem') }}
          </p>
        </button>
      </div>
    </section>

    <!-- Add / Edit Item Dialog -->
    <Dialog v-model:open="itemDialogOpen">
      <DialogContent class="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{{ editingItemId ? $t('menu.editItemTitle') : $t('menu.addItemTitle') }}</DialogTitle>
          <DialogDescription>{{ $t('menu.fillItemDetails') }}</DialogDescription>
        </DialogHeader>

        <div class="grid gap-4 py-2">
          <div class="grid gap-2">
            <Label for="item-name">{{ $t('common.name') }}</Label>
            <Input
              id="item-name"
              v-model="itemForm.name"
              :placeholder="$t('menu.itemNamePlaceholder')"
              @blur="itemTouched.name = true"
            />
            <p v-if="(itemTouched.name || itemSubmitted) && nameError" class="text-xs text-destructive">
              {{ nameError }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="item-description">{{ $t('menu.itemDescription') }}</Label>
            <Textarea
              id="item-description"
              v-model="itemForm.description"
              :placeholder="$t('menu.itemDescPlaceholder')"
              rows="3"
            />
          </div>

          <div class="grid gap-2">
            <Label :for="categories.length > 0 ? 'item-category' : undefined">
              {{ $t('menu.categories') }}
            </Label>
            <Select
              v-if="categories.length > 0"
              v-model="itemForm.category"
              @update:model-value="itemTouched.category = true"
            >
              <SelectTrigger id="item-category">
                <SelectValue :placeholder="$t('menu.selectCategory')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="cat in categories" :key="cat.id" :value="cat.id">
                  {{ categoryDisplayName(cat) }}
                </SelectItem>
              </SelectContent>
            </Select>
            <Button
              v-else
              type="button"
              variant="outline"
              class="justify-start"
              @click="openCategoryDialogFromItem"
            >
              <FolderPlus class="size-4" />
              {{ $t('menu.addCategory') }}
            </Button>
            <p
              v-if="categoryError && (categories.length === 0 || itemTouched.category || itemSubmitted)"
              class="text-xs text-destructive"
            >
              {{ categoryError }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label>{{ $t('menu.tags') }}</Label>
            <TagCombobox
              v-model="itemForm.tags"
              :tags="tags"
              :max="10"
              :disabled="isSavingItem"
              @created="handleTagCreated"
            />
          </div>

          <div class="grid gap-2">
            <Label>{{ $t('menu.stockStatus') }}</Label>
            <div class="flex items-center gap-3 rounded-md border px-3 py-2.5">
              <Switch
                v-model="itemForm.inStock"
                :disabled="isSavingItem"
                :class="
                  itemForm.inStock
                    ? 'data-[state=checked]:bg-[#0A400C]'
                    : 'data-[state=unchecked]:bg-red-700/70'
                "
                :aria-label="itemForm.inStock ? $t('menu.markOutOfStock') : $t('menu.markInStock')"
              />
              <div class="min-w-0">
                <p
                  class="text-sm font-semibold"
                  :class="
                    itemForm.inStock
                      ? 'text-[#0A400C] dark:text-emerald-400'
                      : 'text-red-700 dark:text-red-400'
                  "
                >
                  {{ itemForm.inStock ? $t('menu.inStock') : $t('menu.outOfStock') }}
                </p>
                <p class="text-xs text-muted-foreground">{{ $t('menu.stockHint') }}</p>
              </div>
            </div>
          </div>

          <div class="grid gap-2">
            <Label for="item-price-khr">{{ $t('common.price') }} (KHR)</Label>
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
            <Label>{{ $t('menu.itemImage') }}</Label>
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
                <span>{{ isUploadingImage ? $t('menu.uploadingImage') : itemForm.image ? $t('menu.changeImage') : $t('menu.clickToUploadImage') }}</span>
                <span class="text-xs">{{ $t('menu.imageFormatHint') }}</span>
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
            {{ $t('common.cancel') }}
          </Button>
          <Button :disabled="!canSubmitItem" @click="saveItem">
            {{ isSavingItem ? $t('common.saving') : editingItemId ? $t('common.saveChanges') : $t('menu.addItem') }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <CategoryDialog
      v-model:open="categoryDialogOpen"
      :category="editingCategory"
      :categories="categories"
      @saved="handleCategorySaved"
      @deleted="handleCategoryDeleted"
    />
    <TagManagerDialog v-model:open="tagManagerOpen" :tags="tags" @changed="handleTagsChanged" />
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
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { useI18n } from 'vue-i18n'
import { ConfirmDialog, TagBadge } from '@/components/shared'
import TagCombobox from '@/components/menu/TagCombobox.vue'
import TagManagerDialog from '@/components/menu/TagManagerDialog.vue'
import CategoryDialog from '@/components/menu/CategoryDialog.vue'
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
  ChevronUp,
  ChevronDown,
  Utensils,
  FolderPlus,
  Upload,
  Loader2,
  Image as ImageIcon,
  LayoutGrid,
  AlertCircle,
  Tags,
  Tag as TagIcon,
  Package,
} from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'
import type { Category, MenuItem, Tag } from '@/types/menu'
import {
  fetchCategories,
  reorderCategories,
  createMenuItem,
  updateMenuItem,
  updateMenuItemStock,
  deleteMenuItem,
} from '@/api/menu'
import { fetchTags } from '@/api/tags'
import { uploadImage } from '@/api/upload'

const authStore = useAuthStore()
const { t, locale } = useI18n()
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
const tags = ref<Tag[]>([])
const isLoading = ref(true)
const isSavingItem = ref(false)
const isUploadingImage = ref(false)
const tagManagerOpen = ref(false)

const activeCategory = ref<string>('all')
const activeTag = ref<string>('all')
const stockFilter = ref<string>('all')
const stockUpdating = ref<Record<string, boolean>>({})
const draggingCategoryId = ref<string | null>(null)
const isReorderingCategories = ref(false)

function categoryDisplayName(category: Category) {
  return locale.value.startsWith('km') ? category.nameKm?.trim() || category.name : category.name
}

const activeCategoryData = computed(() => {
  if (activeCategory.value === 'all') {
    return { id: 'all', name: t('menu.allCategories') }
  }
  const category = categories.value.find((c) => c.id === activeCategory.value)
  return category
    ? { ...category, name: categoryDisplayName(category) }
    : { id: '', name: t('menu.managingItems') }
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
  return items.value.filter((item) => {
    const matchesCategory =
      activeCategory.value === 'all' ||
      item.category === activeCategory.value ||
      item.categoryId === activeCategory.value
    const matchesTag =
      activeTag.value === 'all' ||
      (item.tags ?? []).some((tag) => tag.id === activeTag.value)
    const matchesStock =
      stockFilter.value === 'all' ||
      (stockFilter.value === 'in' ? item.inStock : !item.inStock)
    return matchesCategory && matchesTag && matchesStock
  })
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
    const [data, tagData] = await Promise.all([
      fetchCategories(),
      fetchTags().catch(() => []),
      authStore.fetchMe(true),
    ])
    categories.value = data
    tags.value = tagData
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

async function persistCategoryOrder(nextCategories: Category[]) {
  if (isReorderingCategories.value) return

  const previous = categories.value
  const optimistic = nextCategories.map((category, sortOrder) => ({
    ...category,
    sortOrder,
  }))
  categories.value = optimistic
  isReorderingCategories.value = true

  try {
    categories.value = await reorderCategories(optimistic.map((category) => category.id))
  } catch (error: any) {
    categories.value = previous
    toast.error(error?.response?.data?.message || t('menu.categoryReorderFailed'))
  } finally {
    isReorderingCategories.value = false
  }
}

function startCategoryDrag(event: DragEvent, categoryId: string) {
  if (isReorderingCategories.value) {
    event.preventDefault()
    return
  }

  draggingCategoryId.value = categoryId
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', categoryId)
  }
}

function dropCategory(targetId: string) {
  const sourceId = draggingCategoryId.value
  draggingCategoryId.value = null
  if (!sourceId || sourceId === targetId || isReorderingCategories.value) return

  const next = [...categories.value]
  const sourceIndex = next.findIndex((category) => category.id === sourceId)
  const targetIndex = next.findIndex((category) => category.id === targetId)
  if (sourceIndex === -1 || targetIndex === -1) return

  const [moved] = next.splice(sourceIndex, 1)
  next.splice(targetIndex, 0, moved)
  void persistCategoryOrder(next)
}

function moveCategory(categoryId: string, offset: -1 | 1) {
  const index = categories.value.findIndex((category) => category.id === categoryId)
  const targetIndex = index + offset
  if (index < 0 || targetIndex < 0 || targetIndex >= categories.value.length) return

  const next = [...categories.value]
  const [moved] = next.splice(index, 1)
  next.splice(targetIndex, 0, moved)
  void persistCategoryOrder(next)
}

// --- Stock toggles ---
async function setStock(item: MenuItem, next: boolean) {
  if (stockUpdating.value[item.id] || item.inStock === next) return

  const previous = item.inStock
  stockUpdating.value = { ...stockUpdating.value, [item.id]: true }
  item.inStock = next

  try {
    const updated = await updateMenuItemStock(item.id, next)
    Object.assign(item, updated)
    toast.success(next ? t('menu.stockUpdatedIn') : t('menu.stockUpdatedOut'))
  } catch (err: any) {
    item.inStock = previous
    const message = err?.response?.data?.message || t('menu.stockUpdateFailed')
    toast.error(message)
  } finally {
    const pending = { ...stockUpdating.value }
    delete pending[item.id]
    stockUpdating.value = pending
  }
}

// --- Tags ---
function handleTagCreated(tag: Tag) {
  if (!tags.value.some((item) => item.id === tag.id)) {
    tags.value = [...tags.value, tag]
  }
}

function handleTagsChanged(nextTags: Tag[]) {
  const byId = new Map(nextTags.map((tag) => [tag.id, tag]))
  tags.value = nextTags

  items.value = items.value.map((item) => ({
    ...item,
    tags: (item.tags ?? [])
      .filter((tag) => byId.has(tag.id))
      .map((tag) => byId.get(tag.id)!),
  }))

  if (activeTag.value !== 'all' && !byId.has(activeTag.value)) {
    activeTag.value = 'all'
  }
}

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
  tags: string[]
  inStock: boolean
}

const emptyItemForm = (): ItemFormData => ({
  name: '',
  description: '',
  priceKhr: '',
  image: '',
  imagePublicId: '',
  category: activeCategory.value === 'all' ? '' : activeCategory.value,
  tags: [],
  inStock: true,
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
  if (categories.value.length === 0) {
    return 'Create a category first before adding menu items.'
  }
  if (!itemForm.value.category) {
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
  if (categories.value.length === 0) return false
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
    tags: (item.tags ?? []).map((tag) => tag.id).filter(Boolean),
    inStock: item.inStock,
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
  itemSubmitted.value = true

  if (categories.value.length === 0) {
    toast.error('Please add a category first before creating menu items')
    return
  }

  if (hasItemErrors.value) {
    return
  }

  const priceKhr = Number(itemForm.value.priceKhr)
  const trimmedName = itemForm.value.name.trim()
  const tagIds = itemForm.value.tags ?? []

  isSavingItem.value = true
  try {
    if (editingItemId.value) {
      const updated = await updateMenuItem(editingItemId.value, {
        name: trimmedName,
        description: itemForm.value.description,
        priceKhr,
        categoryId: itemForm.value.category,
        imageUrl: itemForm.value.image,
        tagIds,
        inStock: itemForm.value.inStock,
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
        tagIds,
        inStock: itemForm.value.inStock,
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
const editingCategory = ref<Category | null>(null)

function openCategoryDialogFromItem() {
  itemDialogOpen.value = false
  editingCategory.value = null
  categoryDialogOpen.value = true
}

function openAddCategory() {
  editingCategory.value = null
  categoryDialogOpen.value = true
}

function openEditCategory(category: Category) {
  editingCategory.value = category
  categoryDialogOpen.value = true
}

function handleCategorySaved(saved: Category) {
  const existingIndex = categories.value.findIndex((category) => category.id === saved.id)
  const next = [...categories.value]

  if (existingIndex >= 0) {
    next[existingIndex] = saved
  } else {
    next.push(saved)
    activeCategory.value = saved.id
  }

  categories.value = next.sort((left, right) => left.sortOrder - right.sortOrder)
}

function handleCategoryDeleted(categoryId: string) {
  categories.value = categories.value.filter((category) => category.id !== categoryId)
  if (activeCategory.value === categoryId) {
    activeCategory.value = 'all'
  }
}

watch(categoryDialogOpen, (open) => {
  if (!open) editingCategory.value = null
})
</script>
