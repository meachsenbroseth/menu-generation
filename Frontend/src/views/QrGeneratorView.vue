<!-- views/QrGeneratorView.vue -->
<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">QR Code Generator</h1>
      <p class="text-sm text-muted-foreground">Create print-ready QR codes that link customers straight to your menu.</p>
    </div>

    <div class="grid gap-6 lg:grid-cols-[1fr_400px]">
      <!-- Controls -->
      <div class="flex flex-col gap-6">
        <!-- Destination -->
        <Card>
          <CardHeader>
            <CardTitle>Destination</CardTitle>
            <CardDescription>Your menu URL is generated automatically from your restaurant slug.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="grid gap-1.5">
              <Label for="restaurant-slug">Restaurant slug</Label>
              <div class="flex items-center gap-2">
                <span class="shrink-0 text-sm text-muted-foreground">{{ APP_URL }}/m/</span>
                <Input id="restaurant-slug" v-model="slugInput" placeholder="mekong-table" @blur="normalizeSlug" />
              </div>
              <p class="text-xs text-muted-foreground">
                Auto-generated from your restaurant name in
                <router-link to="/settings" class="underline">Settings</router-link>. Edit here to override.
              </p>
            </div>

            <div class="flex items-center gap-2 rounded-md border bg-muted/40 p-3">
              <code class="flex-1 truncate text-sm">{{ config.menuUrl || '—' }}</code>
              <Button variant="outline" size="icon" class="shrink-0" @click="copyUrl" :disabled="!config.menuUrl">
                <Copy class="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <!-- Style -->
        <Card>
          <CardHeader>
            <CardTitle>Style</CardTitle>
            <CardDescription>Colors, size, and error correction for printing.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="grid grid-cols-2 gap-4">
              <div class="grid gap-1.5">
                <Label for="fg-color">Foreground</Label>
                <div class="flex items-center gap-2">
                  <input id="fg-color" v-model="config.fgColor" type="color" class="h-9 w-9 shrink-0 cursor-pointer rounded border" />
                  <Input v-model="config.fgColor" class="w-full" />
                </div>
              </div>
              <div class="grid gap-1.5">
                <Label for="bg-color">Background</Label>
                <div class="flex items-center gap-2">
                  <input id="bg-color" v-model="config.bgColor" type="color" class="h-9 w-9 shrink-0 cursor-pointer rounded border" />
                  <Input v-model="config.bgColor" class="w-full" />
                </div>
              </div>
            </div>

            <div class="grid gap-1.5">
              <Label for="size">Resolution: {{ config.size }}px</Label>
              <input id="size" v-model.number="config.size" type="range" min="400" max="1200" step="100" class="w-full accent-sidebar-primary" />
            </div>

            <Separator />

            <div class="grid gap-1.5">
              <Label for="ecl">Error correction</Label>
              <Select v-model="config.errorCorrectionLevel">
                <SelectTrigger id="ecl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="L">Low (7%) — smallest code</SelectItem>
                  <SelectItem value="M">Medium (15%)</SelectItem>
                  <SelectItem value="Q">Quartile (25%)</SelectItem>
                  <SelectItem value="H">High (30%) — recommended with a logo</SelectItem>
                </SelectContent>
              </Select>
              <p v-if="hasLogo && config.errorCorrectionLevel !== 'H'" class="text-xs text-amber-600">
                A logo covers part of the code — "High" is recommended so it still scans reliably.
              </p>
            </div>
          </CardContent>
        </Card>

        <!-- Logo -->
        <Card>
          <CardHeader>
            <CardTitle>Logo Overlay</CardTitle>
            <CardDescription>Center your restaurant logo in the QR code.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="flex items-center gap-3">
              <div
                v-if="logoPreviewUrl"
                class="flex size-14 shrink-0 items-center justify-center rounded-md border bg-muted p-1"
              >
                <img :src="logoPreviewUrl" alt="Logo preview" class="max-h-full max-w-full rounded" />
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" @click="triggerLogoUpload">
                  <Upload class="mr-1 size-3.5" /> {{ hasLogo ? 'Replace logo' : 'Upload logo' }}
                </Button>
                <Button v-if="hasLogo" variant="ghost" size="sm" class="text-destructive hover:text-destructive" @click="removeLogo">
                  Remove
                </Button>
              </div>
              <input ref="logoInput" type="file" accept="image/png,image/jpeg,image/svg+xml" class="hidden" @change="onLogoSelected" />
            </div>

            <div v-if="hasLogo" class="grid gap-1.5">
              <Label for="logo-size">Logo size: {{ config.logoSizeRatio }}%</Label>
              <input id="logo-size" v-model.number="config.logoSizeRatio" type="range" min="10" max="30" step="1" class="w-full accent-sidebar-primary" />
              <p class="text-xs text-muted-foreground">Keep under 30% of the code so it still scans.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Preview Panel -->
      <div class="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>Scan with your phone to test before printing.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col items-center gap-4">
            <div v-if="!config.menuUrl" class="flex h-64 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed text-center">
              <QrCode class="size-8 text-muted-foreground/50" />
              <p class="text-sm text-muted-foreground">Enter a restaurant slug to generate a QR code</p>
            </div>

            <template v-else>
              <canvas ref="previewCanvas" class="max-w-full rounded-md border" />
              <div class="flex w-full gap-2">
                <Button class="flex-1" @click="downloadSingle">
                  <Download class="mr-1 size-4" /> Download PNG
                </Button>
                <Button variant="outline" class="flex-1" @click="printSingle">
                  <Printer class="mr-1 size-4" /> Print
                </Button>
              </div>
            </template>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import QRCode from 'qrcode'
import { toast } from 'vue-sonner'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Upload, Download, QrCode, Copy, Printer } from '@lucide/vue'
import { APP_URL, getPublicMenuUrl } from '@/lib/urls'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Slug auto-derives from authStore.user?.restaurantSlug, but stays editable/overridable
const slugInput = ref(authStore.user?.restaurantSlug || '')

watch(
  () => authStore.user?.restaurantSlug,
  (newSlug) => {
    if (newSlug && !slugInput.value) {
      slugInput.value = newSlug
    }
  },
  { immediate: true },
)

function normalizeSlug() {
  slugInput.value = slugify(slugInput.value)
}

// Slug used for URL generation — always normalized, so mid-typing state
// (spaces, uppercase) never produces a broken URL
const activeSlug = computed(() => slugify(slugInput.value))

// --- Config (persisted to localStorage so settings survive reloads) ---
type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H'

const STORAGE_KEY = 'qr-generator-config'

interface QrConfig {
  fgColor: string
  bgColor: string
  size: number
  errorCorrectionLevel: ErrorCorrectionLevel
  logoSizeRatio: number
}

const configDefaults: QrConfig = {
  fgColor: '#0A400C',
  bgColor: '#FFFFFF',
  size: 600,
  errorCorrectionLevel: 'H',
  logoSizeRatio: 20,
}

function loadConfig(): QrConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...configDefaults }
    const parsed = JSON.parse(raw) as Partial<QrConfig>
    return { ...configDefaults, ...parsed }
  } catch {
    return { ...configDefaults }
  }
}

const config = reactive<QrConfig & { menuUrl: string }>({
  ...loadConfig(),
  menuUrl: '',
})

watch(
  config,
  (value) => {
    const { menuUrl: _menuUrl, ...persistable } = value
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable))
    } catch {
      /* storage full/blocked — non-fatal */
    }
  },
  { deep: true },
)

watch(
  activeSlug,
  (slug) => {
    config.menuUrl = slug ? getPublicMenuUrl(slug) : ''
  },
  { immediate: true },
)

// --- Logo upload ---
const logoInput = ref<HTMLInputElement | null>(null)
const logoPreviewUrl = ref('')
const logoImage = ref<HTMLImageElement | null>(null)
const hasLogo = computed(() => !!logoImage.value)

function triggerLogoUpload() {
  logoInput.value?.click()
}

function onLogoSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  // Revoke the previous object URL to avoid leaking memory
  if (logoPreviewUrl.value) URL.revokeObjectURL(logoPreviewUrl.value)

  const url = URL.createObjectURL(file)
  const img = new Image()
  img.onload = () => {
    logoPreviewUrl.value = url
    logoImage.value = img
    if (config.errorCorrectionLevel !== 'H') config.errorCorrectionLevel = 'H'
    toast.success('Logo uploaded successfully.')
  }
  img.onerror = () => {
    URL.revokeObjectURL(url)
    toast.error('That file could not be loaded as an image.')
  }
  img.src = url

  // Allow re-selecting the same file later
  input.value = ''
}

function removeLogo() {
  if (logoPreviewUrl.value) URL.revokeObjectURL(logoPreviewUrl.value)
  logoPreviewUrl.value = ''
  logoImage.value = null
  if (logoInput.value) logoInput.value.value = ''
}

// --- Core render: draws QR + optional logo onto the given canvas ---
async function renderQrToCanvas(canvas: HTMLCanvasElement, text: string) {
  const tempCanvas = document.createElement('canvas')
  await QRCode.toCanvas(tempCanvas, text, {
    width: config.size,
    margin: 2,
    errorCorrectionLevel: config.errorCorrectionLevel,
    color: {
      dark: config.fgColor,
      light: config.bgColor,
    },
  })

  const padding = config.size * 0.05
  canvas.width = tempCanvas.width + padding * 2
  canvas.height = tempCanvas.height + padding * 2

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = config.bgColor
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(tempCanvas, padding, padding)

  if (logoImage.value) {
    const logoSize = (tempCanvas.width * config.logoSizeRatio) / 100
    const x = padding + (tempCanvas.width - logoSize) / 2
    const y = padding + (tempCanvas.height - logoSize) / 2

    // Always give the logo a white backing so it stays legible against
    // the QR modules underneath it.
    const backingPadding = logoSize * 0.12
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(x - backingPadding, y - backingPadding, logoSize + backingPadding * 2, logoSize + backingPadding * 2)

    ctx.drawImage(logoImage.value, x, y, logoSize, logoSize)
  }
}

// --- Stale-render guard: increments a token so an in-flight render is
// discarded if a newer one starts (e.g. user drags the size slider fast) ---
let renderToken = 0

async function guardedRender(fn: () => Promise<void>) {
  const token = ++renderToken
  try {
    await fn()
  } catch (error) {
    if (token === renderToken) {
      console.error('QR generation failed:', error)
      toast.error('Failed to generate the QR code. Try different settings.')
    }
  }
}

// --- Preview ---
const previewCanvas = ref<HTMLCanvasElement | null>(null)

async function updatePreview() {
  if (!config.menuUrl) return
  await renderQrToCanvas(previewCanvas.value!, config.menuUrl)
}

function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => {
    if (!blob) {
      toast.error('Could not export the image.')
      return
    }
    const link = document.createElement('a')
    link.download = filename
    link.href = URL.createObjectURL(blob)
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  })
}

function downloadSingle() {
  if (!previewCanvas.value) return
  downloadCanvas(previewCanvas.value, 'menu-qr-code.png')
  toast.success('QR Code downloaded.')
}

function printSingle() {
  if (!previewCanvas.value) return
  printDataUrls([{ dataUrl: previewCanvas.value.toDataURL('image/png'), alt: 'Menu QR' }])
}

// --- Shared print helper: opens a print window, prints, then closes it ---
function printDataUrls(items: { dataUrl: string; alt: string }[]) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    toast.error('Please allow popups to print QR codes.')
    return
  }

  const imagesHtml = items
    .map(
      (item) => `
      <div class="qr-card">
        <img src="${item.dataUrl}" alt="${item.alt}" />
      </div>
    `,
    )
    .join('')

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print QR Codes</title>
        <style>
          body { font-family: 'Inter', 'Nokora', sans-serif; display: flex; flex-wrap: wrap; gap: 20px; justify-content: center; padding: 20px; }
          .qr-card { width: 300px; height: 300px; display: flex; align-items: center; justify-content: center; border: 1px dashed #ccc; }
          img { max-width: 90%; max-height: 90%; }
          @media print { .qr-card { border: none; page-break-inside: avoid; } }
        </style>
      </head>
      <body>${imagesHtml}</body>
    </html>
  `)
  printWindow.document.close()
  printWindow.focus()

  // Close the popup once printing is done (or cancelled)
  printWindow.addEventListener('afterprint', () => printWindow.close())

  setTimeout(() => {
    printWindow.print()
  }, 500)
}

// --- Utilities ---
async function copyUrl() {
  if (!config.menuUrl) return
  try {
    await navigator.clipboard.writeText(config.menuUrl)
    toast.success('URL copied to clipboard.')
  } catch {
    toast.error('Failed to copy URL.')
  }
}

// --- Reactivity: debounced regeneration on any relevant change ---
let debounceTimer: ReturnType<typeof setTimeout> | undefined

async function regenerate() {
  await guardedRender(updatePreview)
}

watch(
  () => [
    config.menuUrl,
    config.fgColor,
    config.bgColor,
    config.size,
    config.errorCorrectionLevel,
    config.logoSizeRatio,
    logoImage.value,
  ],
  () => {
    // Debounce so dragging the size slider doesn't fire 60 renders/sec
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(regenerate, 150)
  },
)

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
  regenerate()

  // Re-render the preview if its canvas resizes (e.g. sidebar toggle)
  if (previewCanvas.value) {
    resizeObserver = new ResizeObserver(() => {
      if (config.menuUrl) regenerate()
    })
    resizeObserver.observe(previewCanvas.value)
  }
})

onBeforeUnmount(() => {
  clearTimeout(debounceTimer)
  resizeObserver?.disconnect()
  if (logoPreviewUrl.value) URL.revokeObjectURL(logoPreviewUrl.value)
})
</script>