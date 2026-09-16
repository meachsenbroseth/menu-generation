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

                <!-- Inline slug availability indicator -->
                <div v-if="isCheckingSlug" class="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 class="size-3.5 animate-spin" />
                  <span>Checking availability...</span>
                </div>
                <div
                  v-else-if="settings.restaurantSlug !== initialSettings.restaurantSlug && slugStatus === 'available'"
                  class="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400"
                >
                  <Check class="size-3.5" />
                  <span>Available</span>
                </div>
                <p
                  v-else-if="settings.restaurantSlug !== initialSettings.restaurantSlug && (slugStatus === 'taken' || slugError)"
                  class="text-xs text-destructive"
                >
                  {{ slugError || 'This menu URL is already taken. Please choose another.' }}
                </p>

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
          <Button :disabled="!isDirty || saving || isCheckingSlug || isSlugTaken" @click="saveSettings">
            <Loader2 v-if="saving" class="mr-1 size-4 animate-spin" />
            Save changes
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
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
} from '@lucide/vue'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/stores/auth'
import { fetchAccount, updateProfile, updateSettings, checkSlugAvailability } from '@/api/account'
import { uploadImage, deleteImage } from '@/api/upload'
import { APP_URL, getPublicMenuUrl } from '@/lib/urls'

const authStore = useAuthStore()

const tabs = [
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance', icon: Palette },
] as const

const activeTab = ref<'business' | 'general' | 'appearance'>('business')
const isLoading = ref(true)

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
  defaultLanguage: 'bilingual' as 'en' | 'km' | 'bilingual',
  roundingMode: '100' as 'none' | '100' | '500',
  taxId: '',
  invoicePrefix: 'POS',
  menuTemplate: 'classic',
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