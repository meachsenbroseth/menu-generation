<!-- views/SettingsView.vue -->
<template>
  <!-- Matched container size and left alignment with AccountView -->
  <div class="flex w-full max-w-4xl flex-col gap-6 p-4 md:p-8">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Settings</h1>
      <p class="text-sm text-muted-foreground">Configure how MenuGen Pro works for your restaurant.</p>
    </div>

    <div class="grid gap-8 lg:grid-cols-[220px_1fr]">
      <!-- Settings nav -->
      <nav class="flex gap-1 overflow-x-auto lg:sticky lg:top-4 lg:flex-col lg:self-start lg:overflow-visible">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors"
          :class="activeTab === tab.id
            ? 'bg-sidebar-primary/10 text-sidebar-primary'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground'"
          @click="activeTab = tab.id"
        >
          <component :is="tab.icon" class="size-4" />
          {{ tab.label }}
        </button>
      </nav>

      <!-- Skeleton loading state -->
      <div v-if="isLoading" class="flex w-full flex-col gap-6">
        <Card>
          <CardHeader>
            <Skeleton class="h-6 w-32" />
            <Skeleton class="h-4 w-64" />
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5"><Skeleton class="h-4 w-28" /><Skeleton class="h-10 w-full" /></div>
              <div class="grid gap-1.5"><Skeleton class="h-4 w-28" /><Skeleton class="h-10 w-full" /></div>
              <div class="grid gap-1.5"><Skeleton class="h-4 w-28" /><Skeleton class="h-10 w-full" /></div>
              <div class="grid gap-1.5"><Skeleton class="h-4 w-28" /><Skeleton class="h-10 w-full" /></div>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Content -->
      <div v-else class="flex w-full flex-col gap-6">
        <!-- Business -->
        <Card v-if="activeTab === 'business'">
          <CardHeader>
            <CardTitle>Business</CardTitle>
            <CardDescription>Your restaurant's identity across the menu, receipts, and QR codes.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="restaurant-name">Restaurant name</Label>
                <Input
                  id="restaurant-name"
                  v-model="settings.restaurantName"
                  placeholder="e.g. Mekong Table"
                  @update:model-value="onNameChange"
                />
              </div>
              <div class="grid gap-1.5">
                <Label for="restaurant-slug">Menu URL slug</Label>
                <div class="flex items-center gap-1.5">
                  <span class="shrink-0 text-sm text-muted-foreground">{{ APP_URL }}/m/</span>
                  <Input
                    id="restaurant-slug"
                    v-model="settings.restaurantSlug"
                    placeholder="mekong-table"
                    @blur="normalizeSlug"
                  />
                </div>
                <p class="text-xs text-muted-foreground">
                  Public menu link: <span class="font-mono text-foreground">{{ getPublicMenuUrl(settings.restaurantSlug) }}</span>
                </p>
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="phone">Phone</Label>
                <Input id="phone" v-model="settings.phone" placeholder="+855 12 345 678" />
              </div>
              <div class="grid gap-1.5">
                <Label for="address">Address</Label>
                <Input id="address" v-model="settings.address" placeholder="#12, St. 240, Phnom Penh" />
              </div>
            </div>

            <Separator />

            <div class="flex items-center gap-4">
              <div
                v-if="logoPreviewUrl"
                class="flex size-16 shrink-0 items-center justify-center rounded-md border bg-muted p-1"
              >
                <img :src="logoPreviewUrl" alt="Restaurant logo" class="max-h-full max-w-full rounded" />
              </div>
              <div v-else class="flex size-16 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                <Store class="size-6" />
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" :disabled="isUploadingLogo" @click="triggerLogoUpload">
                  <Loader2 v-if="isUploadingLogo" class="mr-1 size-3.5 animate-spin" />
                  <Upload v-else class="mr-1 size-3.5" />
                  {{ isUploadingLogo ? 'Uploading...' : logoPreviewUrl ? 'Replace logo' : 'Upload logo' }}
                </Button>
                <Button
                  v-if="logoPreviewUrl"
                  variant="ghost"
                  size="sm"
                  class="text-destructive hover:text-destructive"
                  :disabled="isUploadingLogo"
                  @click="removeLogo"
                >
                  Remove
                </Button>
                <p class="w-full text-xs text-muted-foreground sm:w-auto">Used on receipts, QR codes, and the customer menu. Max 2MB.</p>
              </div>
              <input ref="logoInput" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" @change="onLogoSelected" />
            </div>
          </CardContent>
        </Card>

        <!-- General -->
        <Card v-if="activeTab === 'general'">
          <CardHeader>
            <CardTitle>General</CardTitle>
            <CardDescription>Defaults used across your menu, invoices, and receipts.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="default-currency">Default currency</Label>
                <Select v-model="settings.defaultCurrency">
                  <SelectTrigger id="default-currency"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="KHR">Khmer Riel (KHR)</SelectItem>
                    <SelectItem value="USD">US Dollar (USD)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div class="grid gap-1.5">
                <Label for="vat-rate">VAT rate (%)</Label>
                <Input id="vat-rate" v-model.number="settings.vatRate" type="number" min="0" max="100" step="0.5" />
              </div>
              <div class="grid gap-1.5">
                <Label for="language">Default menu language</Label>
                <Select v-model="settings.defaultLanguage">
                  <SelectTrigger id="language"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="km">Khmer</SelectItem>
                    <SelectItem value="bilingual">Bilingual (EN/KM)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div class="grid gap-1.5">
                <Label for="rounding">Cash rounding</Label>
                <Select v-model="settings.roundingMode">
                  <SelectTrigger id="rounding"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No rounding</SelectItem>
                    <SelectItem value="100">Nearest 100 KHR</SelectItem>
                    <SelectItem value="500">Nearest 500 KHR</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="tax-id">VAT/TIN number</Label>
                <Input id="tax-id" v-model="settings.taxId" placeholder="e.g. 002-8765-4321" />
              </div>
              <div class="grid gap-1.5">
                <Label for="invoice-prefix">Invoice number prefix</Label>
                <Input id="invoice-prefix" v-model="settings.invoicePrefix" placeholder="e.g. POS" />
              </div>
            </div>
          </CardContent>
        </Card>

        <!-- Menu Design (Template Picker + Banner Slider) -->
        <div v-if="activeTab === 'design'" class="flex flex-col gap-6">
          <!-- Template Picker -->
          <Card>
            <CardHeader>
              <CardTitle>Menu Layout Template</CardTitle>
              <CardDescription>Select the layout variant used for your public customer-facing menu.</CardDescription>
            </CardHeader>
            <CardContent>
              <div class="grid gap-4 sm:grid-cols-3">
                <div
                  v-for="tpl in templateOptions"
                  :key="tpl.id"
                  class="cursor-pointer rounded-lg border p-4 transition-all flex flex-col justify-between"
                  :class="settings.menuTemplate === tpl.id
                    ? 'border-sidebar-primary bg-sidebar-primary/10 shadow-sm ring-1 ring-sidebar-primary'
                    : 'border-border hover:border-sidebar-primary/50 hover:bg-accent/50'"
                  @click="settings.menuTemplate = tpl.id"
                >
                  <div class="space-y-2">
                    <div class="flex items-center justify-between">
                      <h4 class="text-sm font-semibold text-foreground">{{ tpl.name }}</h4>
                      <span
                        class="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        :class="settings.menuTemplate === tpl.id
                          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                          : 'bg-muted text-muted-foreground'"
                      >
                        {{ tpl.previewBadge }}
                      </span>
                    </div>
                    <p class="text-xs text-muted-foreground leading-relaxed">{{ tpl.description }}</p>
                  </div>
                  <div
                    class="mt-4 flex items-center gap-1 text-xs font-medium"
                    :class="settings.menuTemplate === tpl.id ? 'text-sidebar-primary' : 'text-muted-foreground'"
                  >
                    <Check v-if="settings.menuTemplate === tpl.id" class="size-3.5" />
                    <span>{{ settings.menuTemplate === tpl.id ? 'Active template' : 'Select' }}</span>
                  </div>
                </div>
              </div>
              <p class="mt-3 text-xs text-muted-foreground">
                Save changes below to apply your selected layout template to your public menu.
              </p>
            </CardContent>
          </Card>

          <!-- Banner Slider Manager -->
          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle>Hero Banner Slides</CardTitle>
                <CardDescription>
                  Promotional banners displayed as an auto-advancing carousel above your menu. Max 8 slides.
                </CardDescription>
              </div>
              <div class="flex items-center gap-3">
                <span class="text-xs text-muted-foreground font-medium">{{ banners.length }} / 8 slides</span>
                <Button
                  variant="outline"
                  size="sm"
                  :disabled="banners.length >= 8 || isUploadingBanner"
                  @click="triggerBannerUpload"
                >
                  <Loader2 v-if="isUploadingBanner" class="mr-1.5 size-3.5 animate-spin" />
                  <Plus v-else class="mr-1.5 size-3.5" />
                  Add slide
                </Button>
                <input
                  ref="bannerFileInput"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  class="hidden"
                  @change="onBannerSelected"
                />
              </div>
            </CardHeader>
            <CardContent>
              <div v-if="isLoadingBanners" class="flex flex-col gap-3 py-6">
                <Skeleton class="h-20 w-full" />
                <Skeleton class="h-20 w-full" />
              </div>

              <!-- Empty state -->
              <div
                v-else-if="banners.length === 0"
                class="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center"
              >
                <LayoutTemplate class="size-8 text-muted-foreground/40" />
                <p class="mt-2 text-sm font-medium text-foreground">No banner slides yet</p>
                <p class="text-xs text-muted-foreground">
                  Upload slides to feature promotions, signature dishes, or special announcements.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  class="mt-4"
                  :disabled="isUploadingBanner"
                  @click="triggerBannerUpload"
                >
                  <Upload class="mr-1.5 size-3.5" />
                  Upload first slide
                </Button>
              </div>

              <!-- Slides List -->
              <div v-else class="flex flex-col gap-3">
                <div
                  v-for="(slide, index) in banners"
                  :key="slide.id"
                  class="flex flex-col sm:flex-row items-start sm:items-center gap-3 rounded-lg border p-3 bg-card transition-colors"
                >
                  <!-- Reorder arrows -->
                  <div class="flex sm:flex-col gap-1 shrink-0 self-center sm:self-auto">
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-7 w-7"
                      :disabled="index === 0"
                      @click="handleMoveBanner(index, 'up')"
                    >
                      <ChevronUp class="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-7 w-7"
                      :disabled="index === banners.length - 1"
                      @click="handleMoveBanner(index, 'down')"
                    >
                      <ChevronDown class="size-4" />
                    </Button>
                  </div>

                  <!-- Thumbnail -->
                  <div class="size-16 sm:size-20 shrink-0 overflow-hidden rounded-md border bg-muted">
                    <img :src="slide.imageUrl" alt="Banner slide" class="size-full object-cover" />
                  </div>

                  <!-- Text inputs -->
                  <div class="grid flex-1 gap-2 w-full sm:grid-cols-2">
                    <div class="grid gap-1">
                      <Label :for="`title-${slide.id}`" class="text-xs text-muted-foreground">Title (optional)</Label>
                      <Input
                        :id="`title-${slide.id}`"
                        v-model="slide.title"
                        placeholder="e.g. Summer Special"
                        class="h-8 text-xs"
                        @blur="handleUpdateBannerText(slide)"
                      />
                    </div>
                    <div class="grid gap-1">
                      <Label :for="`subtitle-${slide.id}`" class="text-xs text-muted-foreground">Subtitle (optional)</Label>
                      <Input
                        :id="`subtitle-${slide.id}`"
                        v-model="slide.subtitle"
                        placeholder="e.g. Get 20% off drinks"
                        class="h-8 text-xs"
                        @blur="handleUpdateBannerText(slide)"
                      />
                    </div>
                  </div>

                  <!-- Active toggle & Delete -->
                  <div class="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <div class="flex items-center gap-1.5">
                      <Switch
                        :id="`active-${slide.id}`"
                        :checked="slide.isActive"
                        @update:checked="handleToggleBannerActive(slide)"
                      />
                      <Label :for="`active-${slide.id}`" class="text-xs text-muted-foreground cursor-pointer">
                        {{ slide.isActive ? 'Active' : 'Hidden' }}
                      </Label>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      @click="handleDeleteBanner(slide, index)"
                    >
                      <Trash2 class="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <!-- Appearance -->
        <Card v-if="activeTab === 'appearance'">
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Customize how MenuGen Pro looks for you and your customers.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="grid gap-1.5">
              <Label>Theme</Label>
              <p class="text-xs text-muted-foreground">Choose how MenuGen Pro looks to you. The customer menu always follows this theme.</p>
              <div class="flex gap-2 pt-1">
                <button
                v-for="mode in themeModes"
                :key="mode.id"
                class="flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors"
                :class="theme === mode.id
                    ? 'border-sidebar-primary bg-sidebar-primary/10 text-sidebar-primary'
                    : 'border-input text-muted-foreground hover:bg-accent'"
                @click="theme = mode.id"
                >
                <component :is="mode.icon" class="size-4" />
                {{ mode.label }}
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        <!-- Sticky Save Bar -->
        <div 
          class="sticky bottom-4 z-20 mt-2 flex items-center justify-end gap-3 rounded-lg border bg-background/80 p-3 shadow-sm backdrop-blur transition-all"
          :class="{ 'opacity-0 translate-y-4 pointer-events-none': !isDirty }"
        >
          <span v-if="savedAt" class="text-xs text-muted-foreground">Last saved {{ savedAt }}</span>
          <Button :disabled="!isDirty || saving" @click="saveSettings">
            <Loader2 v-if="saving" class="mr-1 size-4 animate-spin" />
            Save changes
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  Building2,
  SlidersHorizontal,
  Palette,
  LayoutTemplate,
  Loader2,
  Sun,
  Moon,
  Monitor,
  Upload,
  Store,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Check,
} from '@lucide/vue'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/stores/auth'
import { fetchAccount, updateProfile, updateSettings } from '@/api/account'
import { uploadImage, deleteImage } from '@/api/upload'
import {
  fetchBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  reorderBanners,
} from '@/api/banners'
import type { BannerSlide } from '@/types/banner'
import { APP_URL, getPublicMenuUrl } from '@/lib/urls'

interface BannerSlideItem extends BannerSlide {
  title: string
  subtitle: string
}

const authStore = useAuthStore()

const tabs = [
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'design', label: 'Menu Design', icon: LayoutTemplate },
  { id: 'appearance', label: 'Appearance', icon: Palette },
] as const

const activeTab = ref<'business' | 'general' | 'design' | 'appearance'>('business')
const isLoading = ref(true)

const templateOptions = [
  {
    id: 'classic',
    name: 'Classic Emerald',
    description: 'Traditional balanced bistro layout with elegant serif accents, soft borders, and deep emerald details.',
    previewBadge: 'Balanced & Warm',
  },
  {
    id: 'modern',
    name: 'Modern Clean',
    description: 'Contemporary high-contrast styling with bold typography, prominent imagery, and sleek rounded cards.',
    previewBadge: 'Bold & Sleek',
  },
  {
    id: 'minimal',
    name: 'Minimal Luxe',
    description: 'Refined airy layout with subtle hairline borders, spacious margins, and light minimalist typography.',
    previewBadge: 'Airy & Refined',
  },
] as const

const themeModes = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
] as const

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const { theme } = useTheme()

const initialSettings = reactive({
  restaurantName: '',
  restaurantSlug: '',
  phone: '',
  address: '',
  defaultCurrency: 'KHR' as 'KHR' | 'USD',
  vatRate: 10,
  defaultLanguage: 'bilingual' as 'en' | 'km' | 'bilingual',
  roundingMode: '100' as 'none' | '100' | '500',
  taxId: '',
  invoicePrefix: 'POS',
  menuTemplate: 'classic' as 'classic' | 'modern' | 'minimal',
})

const settings = reactive({ ...initialSettings })

// --- Banner Slider Management ---
const banners = ref<BannerSlideItem[]>([])
const isLoadingBanners = ref(false)
const isUploadingBanner = ref(false)
const bannerFileInput = ref<HTMLInputElement | null>(null)

async function loadBanners() {
  isLoadingBanners.value = true
  try {
    const data = await fetchBanners()
    banners.value = data.map((b) => ({
      ...b,
      title: b.title ?? '',
      subtitle: b.subtitle ?? '',
    }))
  } catch (err) {
    console.error('Failed to load banner slides', err)
  } finally {
    isLoadingBanners.value = false
  }
}

function triggerBannerUpload() {
  if (banners.value.length >= 8) {
    toast.error('Maximum banner slides reached', {
      description: 'You can have at most 8 banner slides.',
    })
    return
  }
  bannerFileInput.value?.click()
}

async function onBannerSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  if (banners.value.length >= 8) {
    toast.error('Maximum banner slides reached', {
      description: 'You can have at most 8 banner slides.',
    })
    return
  }

  if (file.size > 2 * 1024 * 1024) {
    toast.error('Upload failed', { description: 'File size exceeds 2MB limit.' })
    return
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    toast.error('Upload failed', { description: 'Only JPG, PNG, and WEBP images are allowed.' })
    return
  }

  isUploadingBanner.value = true
  try {
    const uploadRes = await uploadImage(file, 'banners')
    const newSlide = await createBanner({
      imageUrl: uploadRes.url,
      imagePublicId: uploadRes.publicId,
      sortOrder: banners.value.length,
    })
    banners.value.push({
      ...newSlide,
      title: newSlide.title ?? '',
      subtitle: newSlide.subtitle ?? '',
    })
    toast.success('Banner slide added.')
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? 'Failed to add banner slide.'
    toast.error(typeof msg === 'string' ? msg : 'Failed to add banner slide.')
  } finally {
    isUploadingBanner.value = false
    if (bannerFileInput.value) bannerFileInput.value.value = ''
  }
}

async function handleUpdateBannerText(slide: BannerSlideItem) {
  try {
    await updateBanner(slide.id, {
      title: slide.title ?? '',
      subtitle: slide.subtitle ?? '',
    })
    toast.success('Banner text updated.')
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? 'Failed to update banner text.'
    toast.error(typeof msg === 'string' ? msg : 'Failed to update banner text.')
  }
}

async function handleToggleBannerActive(slide: BannerSlideItem) {
  const nextActive = !slide.isActive
  slide.isActive = nextActive
  try {
    await updateBanner(slide.id, { isActive: nextActive })
    toast.success(nextActive ? 'Banner slide enabled.' : 'Banner slide hidden.')
  } catch (err: any) {
    slide.isActive = !nextActive
    const msg = err?.response?.data?.message ?? 'Failed to toggle banner slide.'
    toast.error(typeof msg === 'string' ? msg : 'Failed to toggle banner slide.')
  }
}

async function handleMoveBanner(index: number, direction: 'up' | 'down') {
  const targetIndex = direction === 'up' ? index - 1 : index + 1
  if (targetIndex < 0 || targetIndex >= banners.value.length) return

  const reordered = [...banners.value]
  const [removed] = reordered.splice(index, 1)
  reordered.splice(targetIndex, 0, removed)

  banners.value = reordered

  try {
    const updated = await reorderBanners(reordered.map((b) => b.id))
    banners.value = updated.map((b) => ({
      ...b,
      title: b.title ?? '',
      subtitle: b.subtitle ?? '',
    }))
    toast.success('Banner order updated.')
  } catch (err: any) {
    await loadBanners()
    toast.error('Failed to update banner order.')
  }
}

async function handleDeleteBanner(slide: BannerSlideItem, index: number) {
  try {
    await deleteBanner(slide.id)
    banners.value.splice(index, 1)
    toast.success('Banner slide deleted.')
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? 'Failed to delete banner slide.'
    toast.error(typeof msg === 'string' ? msg : 'Failed to delete banner slide.')
  }
}

onMounted(async () => {
  try {
    const data = await fetchAccount()
    const rest = data.restaurant
    const name = rest?.name ?? data.user?.restaurantName ?? data.restaurantName ?? authStore.user?.restaurantName ?? ''
    const slug = rest?.slug ?? data.user?.restaurantSlug ?? data.restaurantSlug ?? slugify(name)
    const phone = data.user?.phone ?? data.phone ?? ''
    const address = rest?.address ?? data.address ?? ''
    const currency = (rest?.defaultCurrency ?? data.defaultCurrency ?? 'KHR') as 'KHR' | 'USD'
    const vatRate = Number(rest?.vatRate ?? data.vatRate ?? 10)
    const language = (rest?.defaultLanguage ?? data.defaultLanguage ?? 'bilingual') as 'en' | 'km' | 'bilingual'
    const roundingMode = (rest?.roundingMode ?? data.roundingMode ?? '100') as 'none' | '100' | '500'
    const taxId = rest?.taxId ?? data.taxId ?? ''
    const invoicePrefix = rest?.invoicePrefix ?? data.invoicePrefix ?? 'POS'
    const menuTemplate = (rest?.menuTemplate ?? data.restaurant?.menuTemplate ?? 'classic') as 'classic' | 'modern' | 'minimal'

    initialSettings.restaurantName = name
    initialSettings.restaurantSlug = slug
    initialSettings.phone = phone
    initialSettings.address = address
    initialSettings.defaultCurrency = currency
    initialSettings.vatRate = vatRate
    initialSettings.defaultLanguage = language
    initialSettings.roundingMode = roundingMode
    initialSettings.taxId = taxId
    initialSettings.invoicePrefix = invoicePrefix
    initialSettings.menuTemplate = menuTemplate

    Object.assign(settings, initialSettings)
    const currentLogo = rest?.logoUrl ?? ''
    initialLogoUrl.value = currentLogo
    logoPreviewUrl.value = currentLogo

    await loadBanners()
  } catch (err) {
    console.error('Failed to load settings', err)
    toast.error('Failed to load restaurant settings.')
  } finally {
    isLoading.value = false
  }
})

const saving = ref(false)
const savedAt = ref('')

let slugManuallyEdited = false

function onNameChange() {
  if (!slugManuallyEdited) {
    settings.restaurantSlug = slugify(settings.restaurantName)
  }
}

function normalizeSlug() {
  const normalized = slugify(settings.restaurantSlug)
  slugManuallyEdited = normalized !== slugify(settings.restaurantName)
  settings.restaurantSlug = normalized
}

// --- Logo ---
const logoInput = ref<HTMLInputElement | null>(null)
const logoPreviewUrl = ref('')
const initialLogoUrl = ref('')
const isUploadingLogo = ref(false)
const logoPublicId = ref('')

function triggerLogoUpload() {
  logoInput.value?.click()
}

async function onLogoSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  if (file.size > 2 * 1024 * 1024) {
    toast.error('Upload failed', { description: 'File size exceeds 2MB limit.' })
    return
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    toast.error('Upload failed', { description: 'Only JPG, PNG, and WEBP images are allowed.' })
    return
  }

  isUploadingLogo.value = true
  try {
    const res = await uploadImage(file, 'logos')
    logoPreviewUrl.value = res.url
    logoPublicId.value = res.publicId
    toast.success('Logo uploaded. Save settings to apply.')
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? 'Failed to upload logo.'
    toast.error(typeof msg === 'string' ? msg : 'Failed to upload logo.')
  } finally {
    isUploadingLogo.value = false
    if (logoInput.value) logoInput.value.value = ''
  }
}

async function removeLogo() {
  if (logoPublicId.value) {
    try {
      await deleteImage(logoPublicId.value)
    } catch (err) {
      console.warn('Failed to delete old logo from Cloudinary', err)
    }
    logoPublicId.value = ''
  }
  logoPreviewUrl.value = ''
  if (logoInput.value) logoInput.value.value = ''
}

const isDirty = computed(() => {
  const settingsDirty = (Object.keys(initialSettings) as (keyof typeof initialSettings)[]).some(
    (key) => settings[key] !== initialSettings[key]
  )
  const logoDirty = logoPreviewUrl.value !== initialLogoUrl.value
  return settingsDirty || logoDirty
})

async function saveSettings() {
  saving.value = true
  try {
    // 1. Profile-shaped fields: if restaurantName changed, update profile and authStore
    if (settings.restaurantName !== initialSettings.restaurantName) {
      const { user: updatedUser } = await updateProfile({
        restaurantName: settings.restaurantName,
      })
      if (authStore.user) {
        authStore.user.restaurantName = updatedUser.restaurantName ?? settings.restaurantName
      }
    }

    // 2. Restaurant-settings-shaped fields: updateSettings
    const { restaurant: updatedRestaurant } = await updateSettings({
      restaurantName: settings.restaurantName,
      restaurantSlug: settings.restaurantSlug,
      phone: settings.phone,
      address: settings.address,
      logoUrl: logoPreviewUrl.value,
      defaultCurrency: settings.defaultCurrency,
      vatRate: settings.vatRate,
      defaultLanguage: settings.defaultLanguage,
      roundingMode: settings.roundingMode,
      taxId: settings.taxId,
      invoicePrefix: settings.invoicePrefix,
      menuTemplate: settings.menuTemplate,
    })

    if (authStore.user) {
      authStore.user.restaurantName = updatedRestaurant.name
      authStore.user.restaurantSlug = updatedRestaurant.slug
    }

    Object.assign(initialSettings, { ...settings })
    initialLogoUrl.value = logoPreviewUrl.value
    savedAt.value = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    toast.success('Settings saved successfully.')
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? 'Failed to save settings.'
    toast.error(typeof msg === 'string' ? msg : 'Failed to save settings.')
  } finally {
    saving.value = false
  }
}
</script>