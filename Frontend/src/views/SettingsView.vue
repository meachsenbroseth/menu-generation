<!-- views/SettingsView.vue -->
<template>
  <!-- Matched container size and left alignment with AccountView -->
  <div class="flex w-full max-w-4xl flex-col gap-6 p-4 md:p-8">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">{{ $t('settings.title') }}</h1>
      <p class="text-sm text-muted-foreground">{{ $t('settings.subtitle') }}</p>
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
            <CardTitle>{{ $t('settings.businessTitle') }}</CardTitle>
            <CardDescription>{{ $t('settings.businessDesc') }}</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="restaurant-name">{{ $t('settings.restaurantName') }}</Label>
                <Input
                  id="restaurant-name"
                  v-model="settings.restaurantName"
                  :placeholder="$t('settings.restaurantNamePlaceholder')"
                  @update:model-value="onNameChange"
                />
              </div>
              <div class="grid gap-1.5">
                <Label for="restaurant-slug">{{ $t('settings.menuUrlSlug') }}</Label>
                <div class="flex items-center gap-1.5">
                  <span class="shrink-0 text-sm text-muted-foreground">{{ APP_URL }}/m/</span>
                  <Input
                    id="restaurant-slug"
                    v-model="settings.restaurantSlug"
                    placeholder="mekong-table"
                    @blur="normalizeSlug"
                  />
                </div>

                <!-- Inline slug availability indicator -->
                <div v-if="isCheckingSlug" class="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 class="size-3.5 animate-spin" />
                  <span>{{ $t('settings.checkingAvailability') }}</span>
                </div>
                <div
                  v-else-if="settings.restaurantSlug !== initialSettings.restaurantSlug && slugStatus === 'available'"
                  class="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400"
                >
                  <Check class="size-3.5" />
                  <span>{{ $t('settings.slugAvailable') }}</span>
                </div>
                <p
                  v-else-if="settings.restaurantSlug !== initialSettings.restaurantSlug && (slugStatus === 'taken' || slugError)"
                  class="text-xs text-destructive"
                >
                  {{ slugError || $t('settings.slugTaken') }}
                </p>

                <p class="text-xs text-muted-foreground">
                  {{ $t('settings.publicMenuLink') }} <span class="font-mono text-foreground">{{ getPublicMenuUrl(settings.restaurantSlug) }}</span>
                </p>
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="phone">{{ $t('settings.phone') }}</Label>
                <Input id="phone" v-model="settings.phone" :placeholder="$t('settings.phonePlaceholder')" />
              </div>
              <div class="grid gap-1.5">
                <Label for="address">{{ $t('settings.address') }}</Label>
                <Input id="address" v-model="settings.address" :placeholder="$t('settings.addressPlaceholder')" />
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
                  {{ isUploadingLogo ? $t('common.loading') : logoPreviewUrl ? $t('settings.replaceLogo') : $t('settings.uploadLogo') }}
                </Button>
                <Button
                  v-if="logoPreviewUrl"
                  variant="ghost"
                  size="sm"
                  class="text-destructive hover:text-destructive"
                  :disabled="isUploadingLogo"
                  @click="removeLogo"
                >
                  {{ $t('common.remove') }}
                </Button>
                <p class="w-full text-xs text-muted-foreground sm:w-auto">{{ $t('settings.logoHint') }}</p>
              </div>
              <input ref="logoInput" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" @change="onLogoSelected" />
            </div>
          </CardContent>
        </Card>

        <!-- Social & Contact -->
        <Card v-if="activeTab === 'social'">
          <CardHeader>
            <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <CardTitle>{{ $t('settings.socialTitle') }}</CardTitle>
                <CardDescription>{{ $t('settings.socialDesc') }}</CardDescription>
              </div>
              <!-- Live preview badges: only show filled-in platforms -->
              <div v-if="activeSocialCount > 0" class="flex items-center gap-1.5 flex-wrap">
                <span class="text-xs text-muted-foreground mr-0.5">{{ $t('settings.activeBadge') }}</span>
                <span
                  v-for="platform in filledPlatforms"
                  :key="platform.id"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border bg-muted/60 text-foreground"
                >
                  <SocialIcon :name="platform.id" class="size-3.5" />
                  {{ platform.label }}
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <!-- Contact Phone Numbers -->
            <div class="grid gap-1.5">
              <Label for="phone-numbers">{{ $t('settings.contactPhoneNumbers') }}</Label>
              <Input
                id="phone-numbers"
                v-model="settings.phoneNumbers"
                placeholder="e.g. +855 12 345 678 / +855 98 765 432"
              />
              <p class="text-xs text-muted-foreground">
                {{ $t('settings.contactPhoneHint') }}
              </p>
            </div>

            <Separator />

            <!-- Social Links Grid -->
            <div>
              <h3 class="text-sm font-medium text-foreground mb-3">{{ $t('settings.socialMediaChannels') }}</h3>
              <div class="grid gap-4 sm:grid-cols-2">
                <!-- Facebook -->
                <div class="grid gap-1.5">
                  <Label for="facebook-url" class="flex items-center gap-2">
                    <SocialIcon name="facebook" class="size-4 text-[#1877F2]" />
                    <span>Facebook URL</span>
                  </Label>
                  <Input
                    id="facebook-url"
                    v-model="settings.facebookUrl"
                    placeholder="https://facebook.com/your-restaurant"
                  />
                </div>

                <!-- Telegram -->
                <div class="grid gap-1.5">
                  <Label for="telegram-url" class="flex items-center gap-2">
                    <SocialIcon name="telegram" class="size-4 text-[#229ED9]" />
                    <span>Telegram URL / Username</span>
                  </Label>
                  <Input
                    id="telegram-url"
                    v-model="settings.telegramUrl"
                    placeholder="https://t.me/your-channel or @username"
                  />
                </div>

                <!-- Instagram -->
                <div class="grid gap-1.5">
                  <Label for="instagram-url" class="flex items-center gap-2">
                    <SocialIcon name="instagram" class="size-4 text-[#E4405F]" />
                    <span>Instagram URL</span>
                  </Label>
                  <Input
                    id="instagram-url"
                    v-model="settings.instagramUrl"
                    placeholder="https://instagram.com/your-restaurant"
                  />
                </div>

                <!-- LINE -->
                <div class="grid gap-1.5">
                  <Label for="line-url" class="flex items-center gap-2">
                    <SocialIcon name="line" class="size-4 text-[#06C755]" />
                    <span>LINE URL / ID</span>
                  </Label>
                  <Input
                    id="line-url"
                    v-model="settings.lineUrl"
                    placeholder="https://line.me/R/ti/p/... or @line-id"
                  />
                </div>

                <!-- TikTok -->
                <div class="grid gap-1.5">
                  <Label for="tiktok-url" class="flex items-center gap-2">
                    <SocialIcon name="tiktok" class="size-4 text-foreground" />
                    <span>TikTok URL</span>
                  </Label>
                  <Input
                    id="tiktok-url"
                    v-model="settings.tiktokUrl"
                    placeholder="https://tiktok.com/@your-restaurant"
                  />
                </div>

                <!-- Google Maps -->
                <div class="grid gap-1.5">
                  <Label for="google-maps-url" class="flex items-center gap-2">
                    <SocialIcon name="googlemaps" class="size-4 text-[#EA4335]" />
                    <span>Google Maps link</span>
                  </Label>
                  <Input
                    id="google-maps-url"
                    v-model="settings.googleMapsUrl"
                    placeholder="https://maps.app.goo.gl/..."
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <!-- General -->
        <Card v-if="activeTab === 'general'">
          <CardHeader>
            <CardTitle>{{ $t('settings.generalTitle') }}</CardTitle>
            <CardDescription>{{ $t('settings.generalDesc') }}</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="default-currency">{{ $t('settings.defaultCurrency') }}</Label>
                <Select v-model="settings.defaultCurrency">
                  <SelectTrigger id="default-currency"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="KHR">Khmer Riel (KHR)</SelectItem>
                    <SelectItem value="USD">US Dollar (USD)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div class="grid gap-1.5">
                <Label for="language">{{ $t('settings.defaultMenuLanguage') }}</Label>
                <Select v-model="settings.defaultLanguage">
                  <SelectTrigger id="language"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="km">Khmer</SelectItem>
                    <SelectItem value="bilingual">{{ $t('settings.bilingual') }}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div class="grid gap-1.5">
                <Label for="rounding">{{ $t('settings.cashRounding') }}</Label>
                <Select v-model="settings.roundingMode">
                  <SelectTrigger id="rounding"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{{ $t('settings.noRounding') }}</SelectItem>
                    <SelectItem value="100">{{ $t('settings.nearest100') }}</SelectItem>
                    <SelectItem value="500">{{ $t('settings.nearest500') }}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="grid gap-1.5">
                <Label for="tax-id">{{ $t('settings.vatTin') }}</Label>
                <Input id="tax-id" v-model="settings.taxId" placeholder="e.g. 002-8765-4321" />
              </div>
              <div class="grid gap-1.5">
                <Label for="invoice-prefix">{{ $t('settings.invoicePrefix') }}</Label>
                <Input id="invoice-prefix" v-model="settings.invoicePrefix" placeholder="e.g. POS" />
              </div>
            </div>
          </CardContent>
        </Card>

        <!-- Appearance -->
        <Card v-if="activeTab === 'appearance'">
          <CardHeader>
            <CardTitle>{{ $t('settings.appearanceTitle') }}</CardTitle>
            <CardDescription>{{ $t('settings.appearanceDesc') }}</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-6">
            <div class="grid gap-1.5">
              <Label>{{ $t('settings.theme') }}</Label>
              <p class="text-xs text-muted-foreground">{{ $t('settings.themeDesc') }}</p>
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

            <Separator />

            <div class="grid gap-1.5">
              <Label>{{ $t('settings.appLanguage') }}</Label>
              <p class="text-xs text-muted-foreground">{{ $t('settings.appLanguageDesc') }}</p>
              <div class="pt-1">
                <LanguageSwitcher variant="dropdown" class="h-9 w-48 justify-between" />
              </div>
            </div>
          </CardContent>
        </Card>

        <!-- Sticky Save Bar -->
        <div 
          class="sticky bottom-4 z-20 mt-2 flex items-center justify-end gap-3 rounded-lg border bg-background/80 p-3 shadow-sm backdrop-blur transition-all"
          :class="{ 'opacity-0 translate-y-4 pointer-events-none': !isDirty }"
        >
          <span v-if="savedAt" class="text-xs text-muted-foreground">{{ $t('common.lastSaved', { time: savedAt }) }}</span>
          <Button :disabled="!isDirty || saving || isCheckingSlug || isSlugTaken" @click="saveSettings">
            <Loader2 v-if="saving" class="mr-1 size-4 animate-spin" />
            {{ saving ? $t('common.saving') : $t('common.saveChanges') }}
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDebounceFn } from '@vueuse/core'
import { toast } from 'vue-sonner'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Building2,
  SlidersHorizontal,
  Palette,
  Loader2,
  Sun,
  Moon,
  Monitor,
  Upload,
  Store,
  Check,
  Share2,
} from '@lucide/vue'
import SocialIcon from '@/components/SocialIcon.vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/stores/auth'
import { fetchAccount, updateProfile, updateSettings, checkSlugAvailability } from '@/api/account'
import { uploadImage, deleteImage } from '@/api/upload'
import { APP_URL, getPublicMenuUrl } from '@/lib/urls'

const authStore = useAuthStore()
const { t } = useI18n()

const tabs = computed(() => [
  { id: 'business', label: t('settings.tabBusiness'), icon: Building2 },
  { id: 'social', label: t('settings.tabSocial'), icon: Share2 },
  { id: 'general', label: t('settings.tabCurrency'), icon: SlidersHorizontal },
  { id: 'appearance', label: t('settings.tabAppearance'), icon: Palette },
] as const)

const activeTab = ref<'business' | 'social' | 'general' | 'appearance'>('business')
const isLoading = ref(true)

const socialPlatforms = [
  { id: 'facebook', label: 'Facebook', key: 'facebookUrl' as const },
  { id: 'telegram', label: 'Telegram', key: 'telegramUrl' as const },
  { id: 'instagram', label: 'Instagram', key: 'instagramUrl' as const },
  { id: 'line', label: 'LINE', key: 'lineUrl' as const },
  { id: 'tiktok', label: 'TikTok', key: 'tiktokUrl' as const },
  { id: 'googlemaps', label: 'Google Maps', key: 'googleMapsUrl' as const },
]

const filledPlatforms = computed(() => {
  return socialPlatforms.filter((p) => !!settings[p.key]?.trim())
})

const activeSocialCount = computed(() => filledPlatforms.value.length)

const themeModes = computed(() => [
  { id: 'light', label: t('common.light'), icon: Sun },
  { id: 'dark', label: t('common.dark'), icon: Moon },
  { id: 'system', label: t('common.system'), icon: Monitor },
] as const)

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
  defaultLanguage: 'bilingual' as 'en' | 'km' | 'bilingual',
  roundingMode: '100' as 'none' | '100' | '500',
  taxId: '',
  invoicePrefix: 'POS',
  menuTemplate: 'classic',
  phoneNumbers: '',
  facebookUrl: '',
  telegramUrl: '',
  instagramUrl: '',
  lineUrl: '',
  tiktokUrl: '',
  googleMapsUrl: '',
})

const settings = reactive({ ...initialSettings })

// --- Slug availability validation state ---
const isCheckingSlug = ref(false)
const slugStatus = ref<'idle' | 'available' | 'taken'>('idle')
const slugError = ref('')

const isSlugTaken = computed(() => {
  if (settings.restaurantSlug === initialSettings.restaurantSlug) return false
  return slugStatus.value === 'taken' || !!slugError.value
})

const checkAvailabilityDebounced = useDebounceFn(async (targetSlug: string) => {
  // If slug has reverted to the initial/loaded slug
  if (targetSlug === initialSettings.restaurantSlug) {
    if (settings.restaurantSlug === targetSlug) {
      isCheckingSlug.value = false
      slugStatus.value = 'idle'
      slugError.value = ''
    }
    return
  }

  // Format check: empty
  if (!targetSlug.trim()) {
    if (settings.restaurantSlug === targetSlug) {
      isCheckingSlug.value = false
      slugStatus.value = 'taken'
      slugError.value = 'Slug cannot be empty.'
    }
    return
  }

  try {
    const res = await checkSlugAvailability(targetSlug)
    if (settings.restaurantSlug === targetSlug) {
      if (res.available) {
        slugStatus.value = 'available'
        slugError.value = ''
      } else {
        slugStatus.value = 'taken'
        slugError.value = res.reason || 'This menu URL is already taken. Please choose another.'
      }
    }
  } catch (err: any) {
    if (settings.restaurantSlug === targetSlug) {
      slugStatus.value = 'taken'
      slugError.value = err?.response?.data?.message || 'Error checking slug availability.'
    }
  } finally {
    if (settings.restaurantSlug === targetSlug) {
      isCheckingSlug.value = false
    }
  }
}, 450)

watch(
  () => settings.restaurantSlug,
  (newSlug) => {
    if (isLoading.value) return

    // If the slug hasn't changed from what was already loaded, skip check entirely
    if (newSlug === initialSettings.restaurantSlug) {
      ;(checkAvailabilityDebounced as any).cancel?.()
      isCheckingSlug.value = false
      slugStatus.value = 'idle'
      slugError.value = ''
      return
    }

    isCheckingSlug.value = true
    slugStatus.value = 'idle'
    slugError.value = ''
    checkAvailabilityDebounced(newSlug)
  },
)

onMounted(async () => {
  try {
    const data = await fetchAccount()
    const rest = data.restaurant
    const name = rest?.name ?? data.user?.restaurantName ?? data.restaurantName ?? authStore.user?.restaurantName ?? ''
    const slug = rest?.slug ?? data.user?.restaurantSlug ?? data.restaurantSlug ?? slugify(name)
    const phone = data.user?.phone ?? data.phone ?? ''
    const address = rest?.address ?? data.address ?? ''
    const currency = (rest?.defaultCurrency ?? data.defaultCurrency ?? 'KHR') as 'KHR' | 'USD'
    const language = (rest?.defaultLanguage ?? data.defaultLanguage ?? 'bilingual') as 'en' | 'km' | 'bilingual'
    const roundingMode = (rest?.roundingMode ?? data.roundingMode ?? '100') as 'none' | '100' | '500'
    const taxId = rest?.taxId ?? data.taxId ?? ''
    const invoicePrefix = rest?.invoicePrefix ?? data.invoicePrefix ?? 'POS'
    const menuTemplate = (rest?.menuTemplate ?? data.restaurant?.menuTemplate ?? 'classic') as string
    const phoneNumbers = rest?.phoneNumbers ?? data.phoneNumbers ?? ''
    const facebookUrl = rest?.facebookUrl ?? data.facebookUrl ?? ''
    const telegramUrl = rest?.telegramUrl ?? data.telegramUrl ?? ''
    const instagramUrl = rest?.instagramUrl ?? data.instagramUrl ?? ''
    const lineUrl = rest?.lineUrl ?? data.lineUrl ?? ''
    const tiktokUrl = rest?.tiktokUrl ?? data.tiktokUrl ?? ''
    const googleMapsUrl = rest?.googleMapsUrl ?? data.googleMapsUrl ?? ''

    initialSettings.restaurantName = name
    initialSettings.restaurantSlug = slug
    initialSettings.phone = phone
    initialSettings.address = address
    initialSettings.defaultCurrency = currency
    initialSettings.defaultLanguage = language
    initialSettings.roundingMode = roundingMode
    initialSettings.taxId = taxId
    initialSettings.invoicePrefix = invoicePrefix
    initialSettings.menuTemplate = menuTemplate
    initialSettings.phoneNumbers = phoneNumbers
    initialSettings.facebookUrl = facebookUrl
    initialSettings.telegramUrl = telegramUrl
    initialSettings.instagramUrl = instagramUrl
    initialSettings.lineUrl = lineUrl
    initialSettings.tiktokUrl = tiktokUrl
    initialSettings.googleMapsUrl = googleMapsUrl

    Object.assign(settings, initialSettings)
    const currentLogo = rest?.logoUrl ?? ''
    initialLogoUrl.value = currentLogo
    logoPreviewUrl.value = currentLogo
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
      defaultLanguage: settings.defaultLanguage,
      roundingMode: settings.roundingMode,
      taxId: settings.taxId,
      invoicePrefix: settings.invoicePrefix,
      menuTemplate: settings.menuTemplate,
      phoneNumbers: settings.phoneNumbers,
      facebookUrl: settings.facebookUrl,
      telegramUrl: settings.telegramUrl,
      instagramUrl: settings.instagramUrl,
      lineUrl: settings.lineUrl,
      tiktokUrl: settings.tiktokUrl,
      googleMapsUrl: settings.googleMapsUrl,
    })

    if (authStore.user) {
      authStore.user.restaurantName = updatedRestaurant.name
      authStore.user.restaurantSlug = updatedRestaurant.slug
    }

    Object.assign(initialSettings, { ...settings })
    initialLogoUrl.value = logoPreviewUrl.value
    savedAt.value = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    isCheckingSlug.value = false
    slugStatus.value = 'idle'
    slugError.value = ''
    toast.success('Settings saved successfully.')
  } catch (err: any) {
    if (err?.response?.status === 409) {
      const msg = err?.response?.data?.message || 'This menu URL is already taken. Please choose another.'
      slugStatus.value = 'taken'
      slugError.value = msg
      toast.error(msg)
    } else {
      const msg = err?.response?.data?.message ?? 'Failed to save settings.'
      toast.error(typeof msg === 'string' ? msg : 'Failed to save settings.')
    }
  } finally {
    saving.value = false
  }
}
</script>