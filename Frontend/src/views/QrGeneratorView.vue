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
              <Button variant="outline" size="icon" class="shrink-0" :disabled="!config.menuUrl" @click="copyUrl">
                <Copy class="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <!-- Style -->
        <Card>
          <CardHeader>
            <CardTitle>Style</CardTitle>
            <CardDescription>Foreground and background colors for printing.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="grid grid-cols-2 gap-4">
              <div class="grid gap-1.5">
                <Label for="fg-color">Foreground (QR modules)</Label>
                <div class="flex items-center gap-2">
                  <input id="fg-color" v-model="config.fgColor" type="color" class="h-9 w-9 shrink-0 cursor-pointer rounded border" />
                  <Input v-model="config.fgColor" class="w-full font-mono text-xs" />
                </div>
              </div>
              <div class="grid gap-1.5">
                <Label for="bg-color">Background</Label>
                <div class="flex items-center gap-2">
                  <input id="bg-color" v-model="config.bgColor" type="color" class="h-9 w-9 shrink-0 cursor-pointer rounded border" />
                  <Input v-model="config.bgColor" class="w-full font-mono text-xs" />
                </div>
              </div>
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
                <img :src="logoPreviewUrl" alt="Logo preview" class="max-h-full max-w-full rounded object-contain" />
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
              <div class="flex items-center justify-between">
                <Label for="logo-size">Logo size: {{ config.logoSizeRatio }}%</Label>
                <span class="text-xs text-muted-foreground">Safe maximum: 24%</span>
              </div>
              <input id="logo-size" v-model.number="config.logoSizeRatio" type="range" min="10" max="24" step="1" class="w-full accent-sidebar-primary" />
              <p class="text-xs text-muted-foreground">
                Capped at 24% with rounded backing to guarantee the logo stays safely within the 30% error-recovery capacity.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Preview Panel -->
      <div class="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>Scan with your phone camera to test before printing.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col items-center gap-4">
            <div v-if="!config.menuUrl" class="flex h-64 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed text-center">
              <QrCode class="size-8 text-muted-foreground/50" />
              <p class="text-sm text-muted-foreground">Enter a restaurant slug to generate a QR code</p>
            </div>

            <template v-else>
              <div class="flex w-full items-center justify-center p-2 bg-muted/20 rounded-lg">
                <canvas ref="previewCanvas" class="max-w-full aspect-square rounded-md border shadow-xs" />
              </div>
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
import { Upload, Download, QrCode, Copy, Printer } from '@lucide/vue'
import { APP_URL, getPublicMenuUrl } from '@/lib/urls'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

// Fixed sensible defaults: 800px print-ready resolution and High (30%) error correction
const QR_SIZE = 800
const QR_ERROR_CORRECTION_LEVEL = 'H'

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
const STORAGE_KEY = 'qr-generator-config'

interface QrConfig {
  fgColor: string
  bgColor: string
  logoSizeRatio: number
}

const configDefaults: QrConfig = {
  fgColor: '#0A400C',
  bgColor: '#FFFFFF',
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

watch(
  hasLogo,
  (active) => {
    // Clamp logo size ratio if saved config had an unsafe value
    if (active && config.logoSizeRatio > 24) {
      config.logoSizeRatio = 20
    }
  },
  { immediate: true },
)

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
    if (config.logoSizeRatio > 24) config.logoSizeRatio = 20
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

// Helper: draw rounded rectangle for logo backing to avoid blocking corner modules
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r)
  } else {
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.arcTo(x + w, y, x + w, y + r, r)
    ctx.lineTo(x + w, y + h - r)
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
    ctx.lineTo(x + r, y + h)
    ctx.arcTo(x, y + h, x, y + h - r, r)
    ctx.lineTo(x, y + r)
    ctx.arcTo(x, y, x + r, y, r)
  }
  ctx.closePath()
}

// --- Core render: draws QR + optional logo onto the given canvas ---
async function renderQrToCanvas(canvas: HTMLCanvasElement, text: string) {
  const sanitizedUrl = encodeURI(text.trim())

  // Render QR symbol with ISO/IEC 18004 compliant 4-module quiet zone (margin: 4)
  // Hardcoded fixed resolution of 800px and 'H' (30%) error correction for optimal print & scan reliability
  const tempCanvas = document.createElement('canvas')
  await QRCode.toCanvas(tempCanvas, sanitizedUrl, {
    width: QR_SIZE,
    margin: 4, // 4-module quiet zone standard for reliable camera detection
    errorCorrectionLevel: QR_ERROR_CORRECTION_LEVEL,
    color: {
      dark: config.fgColor,
      light: config.bgColor,
    },
  })

  // Keep canvas buffer synchronized with requested resolution
  if (canvas.width !== tempCanvas.width || canvas.height !== tempCanvas.height) {
    canvas.width = tempCanvas.width
    canvas.height = tempCanvas.height
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = config.bgColor
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(tempCanvas, 0, 0)

  // Overlay centered logo with a soft rounded backing
  if (logoImage.value) {
    // Clamp logo ratio to max 24% to stay safely under the 30% H-level threshold
    const safeRatio = Math.min(config.logoSizeRatio, 24)
    const logoSize = (tempCanvas.width * safeRatio) / 100
    const x = (tempCanvas.width - logoSize) / 2
    const y = (tempCanvas.height - logoSize) / 2

    // Rounded backing with 8% padding matches the QR background color
    const backingPadding = Math.round(logoSize * 0.08)
    const backingX = x - backingPadding
    const backingY = y - backingPadding
    const backingW = logoSize + backingPadding * 2
    const backingH = logoSize + backingPadding * 2
    const cornerRadius = Math.max(4, Math.round(backingW * 0.12))

    ctx.fillStyle = config.bgColor || '#FFFFFF'
    drawRoundedRect(ctx, backingX, backingY, backingW, backingH, cornerRadius)
    ctx.fill()

    // Draw the logo image
    ctx.drawImage(logoImage.value, x, y, logoSize, logoSize)
  }
}

// --- Stale-render guard: increments a token so an in-flight render is
// discarded if a newer one starts ---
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
  if (!config.menuUrl || !previewCanvas.value) return
  await renderQrToCanvas(previewCanvas.value, config.menuUrl)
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
    config.logoSizeRatio,
    logoImage.value,
  ],
  () => {
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(regenerate, 120)
  },
)

onMounted(() => {
  regenerate()
})

onBeforeUnmount(() => {
  clearTimeout(debounceTimer)
  if (logoPreviewUrl.value) URL.revokeObjectURL(logoPreviewUrl.value)
})
</script>