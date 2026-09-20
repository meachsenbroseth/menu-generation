<!-- views/MenuDesignView.vue -->
<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Menu Design</h1>
        <p class="text-sm text-muted-foreground">
          Manage promotional banner slides displayed in the hero carousel on your customer-facing digital menu.
        </p>
      </div>
      <a
        v-if="restaurantSlug"
        :href="getPublicMenuUrl(restaurantSlug)"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-xs hover:bg-accent hover:text-foreground transition-colors shrink-0 self-start sm:self-auto"
      >
        <span>View live menu</span>
        <ExternalLink class="size-3.5" />
      </a>
    </div>

    <!-- Skeleton loading state -->
    <div v-if="isLoading" class="flex w-full flex-col gap-6">
      <Card>
        <CardHeader>
          <Skeleton class="h-6 w-36" />
          <Skeleton class="h-4 w-60" />
        </CardHeader>
        <CardContent class="flex flex-col gap-3">
          <Skeleton class="h-24 w-full rounded-2xl" />
          <Skeleton class="h-24 w-full rounded-2xl" />
        </CardContent>
      </Card>
    </div>

    <div v-else class="flex w-full flex-col gap-6">
      <!-- ─── Hero Banner Slides Manager ─────────────────────────────────── -->
      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle>Hero Banner Slides</CardTitle>
            <CardDescription>
              Promotional banners displayed as an auto-advancing carousel above your menu items. Up to {{ maxBannerSlides === null ? '0' : maxBannerSlides === -1 ? 'Unlimited' : maxBannerSlides }} slides.
            </CardDescription>
          </div>
          <div class="flex items-center gap-3">
            <Badge
              variant="secondary"
              class="text-xs font-normal"
              :class="{ 'text-destructive border-destructive/30': isAtBannerLimit }"
            >
              <template v-if="maxBannerSlides === null">
                {{ banners.length }} slides (No plan)
              </template>
              <template v-else-if="maxBannerSlides === -1">
                {{ banners.length }} / ∞ slides used
              </template>
              <template v-else>
                {{ banners.length }} / {{ maxBannerSlides }} slides used
              </template>
            </Badge>
            <Button
              variant="outline"
              size="sm"
              :disabled="isAtBannerLimit || isUploadingBanner"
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
          <!-- Plan limit banner when limit reached -->
          <div
            v-if="isAtBannerLimit"
            class="mb-4 flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-700 dark:text-amber-400"
          >
            <AlertCircle class="size-4 shrink-0" />
            <span>{{ bannerLimitMessage }}</span>
          </div>

          <div v-if="isLoadingBanners" class="flex flex-col gap-3 py-6">
            <Skeleton class="h-24 w-full rounded-2xl" />
            <Skeleton class="h-24 w-full rounded-2xl" />
          </div>

          <!-- Empty state -->
          <div
            v-else-if="banners.length === 0"
            class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 p-8 text-center bg-card/40"
          >
            <div class="rounded-xl bg-muted/60 p-3">
              <LayoutTemplate class="size-8 text-muted-foreground/50" />
            </div>
            <p class="mt-3 text-sm font-semibold text-foreground">No banner slides yet</p>
            <p class="text-xs text-muted-foreground max-w-sm mt-1">
              Upload slides to feature promotions, signature dishes, or special announcements in your menu's hero carousel.
            </p>
            <Button
              variant="outline"
              size="sm"
              class="mt-4"
              :disabled="isAtBannerLimit || isUploadingBanner"
              @click="triggerBannerUpload"
            >
              <Upload class="mr-1.5 size-3.5" />
              Upload first slide
            </Button>
          </div>

          <!-- Slides List (Horizontal cards matching item card language: thumbnail-left, content-center, actions-right) -->
          <div v-else class="flex flex-col gap-3">
            <div
              v-for="(slide, index) in banners"
              :key="slide.id"
              class="group rounded-2xl border border-border/70 bg-card p-3.5 shadow-xs hover:border-primary/40 hover:shadow-sm transition-all flex items-center gap-3 sm:gap-4"
            >
              <!-- Far Left: Reorder arrows -->
              <div class="flex flex-col gap-1 shrink-0 self-center">
                <Button
                  variant="ghost"
                  size="icon"
                  class="h-7 w-7 text-muted-foreground hover:text-foreground"
                  :disabled="index === 0"
                  @click="handleMoveBanner(index, 'up')"
                >
                  <ChevronUp class="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  class="h-7 w-7 text-muted-foreground hover:text-foreground"
                  :disabled="index === banners.length - 1"
                  @click="handleMoveBanner(index, 'down')"
                >
                  <ChevronDown class="size-4" />
                </Button>
              </div>

              <!-- Left: Thumbnail (mirrors CustomerMenu.vue item card size-20 sm:size-24 rounded-xl) -->
              <div class="size-20 sm:size-24 rounded-xl overflow-hidden shrink-0 bg-muted/60 border border-border/40">
                <img
                  :src="slide.imageUrl"
                  alt="Banner slide"
                  class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <!-- Center: Title + Subtitle inputs stacked vertically -->
              <div class="flex-1 min-w-0 flex flex-col gap-2">
                <div class="grid gap-1">
                  <Label :for="`title-${slide.id}`" class="text-xs font-medium text-muted-foreground">
                    Title (optional)
                  </Label>
                  <Input
                    :id="`title-${slide.id}`"
                    v-model="slide.title"
                    placeholder="e.g. Summer Special"
                    class="h-8 text-xs font-semibold text-foreground placeholder:font-normal"
                    @blur="handleUpdateBannerText(slide)"
                  />
                </div>
                <div class="grid gap-1">
                  <Label :for="`subtitle-${slide.id}`" class="text-xs font-medium text-muted-foreground">
                    Subtitle (optional)
                  </Label>
                  <Input
                    :id="`subtitle-${slide.id}`"
                    v-model="slide.subtitle"
                    placeholder="e.g. Get 20% off drinks"
                    class="h-8 text-xs text-muted-foreground placeholder:text-muted-foreground/60"
                    @blur="handleUpdateBannerText(slide)"
                  />
                </div>
              </div>

              <!-- Right: Active toggle & Delete with confirmation -->
              <div class="flex flex-col sm:flex-row items-end sm:items-center gap-3 shrink-0 self-center pl-2">
                <div class="flex items-center gap-2">
                  <Switch
                    :id="`active-${slide.id}`"
                    :model-value="slide.isActive"
                    @update:model-value="(val: boolean) => handleToggleBannerActive(slide, val)"
                  />
                  <Label
                    :for="`active-${slide.id}`"
                    class="text-xs font-medium text-muted-foreground cursor-pointer whitespace-nowrap"
                  >
                    {{ slide.isActive ? 'Active' : 'Hidden' }}
                  </Label>
                </div>

                <AlertDialog>
                  <AlertDialogTrigger as-child>
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      title="Delete slide"
                    >
                      <Trash2 class="size-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this banner slide?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This can't be undone. This banner slide and its image will be permanently deleted.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        @click="handleDeleteBanner(slide, index)"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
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
import {
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Upload,
  LayoutTemplate,
  AlertCircle,
} from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'
import { fetchAccount } from '@/api/account'
import { uploadImage } from '@/api/upload'
import {
  fetchBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  reorderBanners,
} from '@/api/banners'
import type { BannerSlide } from '@/types/banner'
import { getPublicMenuUrl } from '@/lib/urls'

interface BannerSlideItem extends BannerSlide {
  title: string
  subtitle: string
}

const isLoading = ref(true)
const restaurantSlug = ref('')

const authStore = useAuthStore()
const maxBannerSlides = computed<number | null>(() => authStore.user?.plan?.maxBannerSlides ?? null)
const isAtBannerLimit = computed(() => {
  if (maxBannerSlides.value === null) return true
  if (maxBannerSlides.value === -1) return false
  return banners.value.length >= maxBannerSlides.value
})
const bannerLimitMessage = computed(() => {
  if (maxBannerSlides.value === null) {
    return 'No active plan found for your account. Please contact support to assign a plan.'
  }
  const planName = authStore.user?.plan?.name ?? 'Current Plan'
  return `Banner slide limit reached for your plan (${planName}: ${maxBannerSlides.value}). Upgrade to add more.`
})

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
  if (isAtBannerLimit.value) {
    toast.error(bannerLimitMessage.value)
    return
  }
  bannerFileInput.value?.click()
}

async function onBannerSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  if (isAtBannerLimit.value) {
    toast.error(bannerLimitMessage.value)
    if (bannerFileInput.value) bannerFileInput.value.value = ''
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

async function handleToggleBannerActive(slide: BannerSlideItem, nextActive?: boolean) {
  const targetActive = nextActive !== undefined ? nextActive : !slide.isActive
  const prevActive = slide.isActive
  slide.isActive = targetActive
  try {
    await updateBanner(slide.id, { isActive: targetActive })
    toast.success(targetActive ? 'Banner slide enabled.' : 'Banner slide hidden.')
  } catch (err: any) {
    slide.isActive = prevActive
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
    const [data] = await Promise.all([
      fetchAccount(),
      authStore.fetchMe(true),
    ])
    const rest = data.restaurant
    restaurantSlug.value = rest?.slug ?? data.user?.restaurantSlug ?? data.restaurantSlug ?? ''
    await loadBanners()
  } catch (err) {
    console.error('Failed to load menu design data', err)
    toast.error('Failed to load menu design settings.')
  } finally {
    isLoading.value = false
  }
})
</script>
