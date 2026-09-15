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
              <code class="flex-1 truncate text-sm">{{ config.menuUrl }}</code>
              <Button variant="outline" size="icon" class="shrink-0" @click="copyUrl" :disabled="!config.menuUrl">
                <Copy class="size-4" />
              </Button>
            </div>

            <Separator />

            <div class="flex items-center justify-between rounded-md border p-3">
              <div>
                <p class="text-sm font-medium">Table-specific QR codes</p>
                <p class="text-xs text-muted-foreground">Generate a batch of codes, one per table.</p>
              </div>
              <Switch v-model:checked="batchMode" />
            </div>

            <div v-if="batchMode" class="grid gap-1.5">
              <Label for="table-numbers">Table numbers</Label>
              <Input
                id="table-numbers"
                v-model="tableNumbersInput"
                placeholder="e.g. 1-10, 12, 15-18"
              />
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="preset in tablePresets"
                  :key="preset.label"
                  type="button"
                  class="rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  @click="tableNumbersInput = preset.value"
                >
                  {{ preset.label }}
                </button>
              </div>
              <p class="text-xs" :class="tableParseError ? 'text-destructive' : 'text-muted-foreground'">
                {{ tableParseError || `${parsedTables.length} table(s) will be generated.` }}
              </p>
            </div>
          </CardContent>
        </Card>

        <!-- Style & Label -->
        <Card>
          <CardHeader>
            <CardTitle>Style & Label</CardTitle>
            <CardDescription>Colors, size, and text overlays for printing.</CardDescription>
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

            <div class="flex items-center justify-between rounded-md border p-3">
              <div>
                <p class="text-sm font-medium">Include Text Label</p>
                <p class="text-xs text-muted-foreground">Add a caption below the QR code.</p>
              </div>
              <Switch v-model:checked="config.includeLabel" />
            </div>

            <div v-if="config.includeLabel && !batchMode" class="grid gap-1.5">
              <Label for="label-text">Label Text</Label>
              <Input id="label-text" v-model="config.labelText" placeholder="e.g. Scan for Menu" />
            </div>
            <p v-if="config.includeLabel && batchMode" class="text-xs text-muted-foreground">
              Batch mode automatically labels each code "Table [Number]".
            </p>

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

            <div v-if="hasLogo" class="flex items-center justify-between rounded-md border p-3">
              <div>
                <p class="text-sm font-medium">White backing behind logo</p>
                <p class="text-xs text-muted-foreground">Improves scan reliability on busy logos.</p>
              </div>
              <Switch v-model:checked="config.logoBacking" />
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Preview Panel -->
      <div class="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription v-if="!batchMode">Scan with your phone to test before printing.</CardDescription>
            <CardDescription v-else>{{ tableCanvases.length }} table code(s) ready to print.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col items-center gap-4">
            <div v-if="!config.menuUrl" class="flex h-64 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed text-center">
              <QrCode class="size-8 text-muted-foreground/50" />
              <p class="text-sm text-muted-foreground">Enter a restaurant slug to generate a QR code</p>
            </div>

            <!-- Single Mode -->
            <template v-else-if="!batchMode">
              <canvas ref="previewCanvas" class="max-w-full rounded-md border" />
              <Button class="w-full" @click="downloadSingle">
                <Download class="mr-1 size-4" /> Download PNG
              </Button>
            </template>

            <!-- Batch Mode -->
            <template v-else>
              <div v-if="tableParseError" class="flex h-64 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed text-center">
                <TriangleAlert class="size-8 text-muted-foreground/50" />
                <p class="text-sm text-muted-foreground">Fix the table numbers to see a preview</p>
              </div>

              <template v-else>
                <div class="flex w-full gap-2">
                  <Button class="flex-1" @click="downloadAllBatch" :disabled="isGenerating || !tableCanvases.length">
                    <Download class="mr-1 size-4" /> Download All
                  </Button>
                  <Button variant="outline" class="flex-1" @click="printBatch" :disabled="isGenerating || !tableCanvases.length">
                    <Printer class="mr-1 size-4" /> Print All
                  </Button>
                </div>

                <div v-if="isGenerating" class="flex w-full justify-center py-10">
                  <Loader2 class="size-6 animate-spin text-muted-foreground" />
                </div>

                <div v-else class="grid w-full grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-2">
                  <div v-for="item in tableCanvases" :key="item.table" class="flex flex-col items-center gap-2 rounded-md border p-2 bg-muted/30">
                    <img :src="item.dataUrl" :alt="`Table ${item.table} QR`" class="w-full rounded bg-white" />
                    <Button variant="outline" size="sm" class="w-full" @click="downloadTable(item)">
                      <Download class="mr-1 size-3.5" /> Table {{ item.table }}
                    </Button>
                  </div>
                </div>
              </template>
            </template>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick, onMounted } from 'vue'
import QRCode from 'qrcode'
import { toast } from 'vue-sonner'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Upload, Download, QrCode, Copy, Printer, Loader2, TriangleAlert } from '@lucide/vue'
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

// --- Config ---
type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H'

const config = reactive({
  menuUrl: '', // derived below via getPublicMenuUrl
  fgColor: '#0A400C',
  bgColor: '#FFFFFF',
  size: 600,
  errorCorrectionLevel: 'H' as ErrorCorrectionLevel,
  logoSizeRatio: 20,
  logoBacking: true,
  includeLabel: true,
  labelText: 'Scan for Menu',
})

watch(
  slugInput,
  (slug) => {
    config.menuUrl = slug ? getPublicMenuUrl(slug) : ''
  },
  { immediate: true },
)

const batchMode = ref(false)
const isGenerating = ref(false)

// --- Table numbers: flexible "1-10, 12, 15-18" style input ---
const tableNumbersInput = ref('1-10')

const tablePresets = [
  { label: '1–10', value: '1-10' },
  { label: '1–20', value: '1-20' },
  { label: '1–50', value: '1-50' },
]

function parseTableNumbers(input: string): { tables: number[]; error: string } {
  const trimmed = input.trim()
  if (!trimmed) return { tables: [], error: 'Enter at least one table number.' }

  const set = new Set<number>()
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean)

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/)
    if (rangeMatch) {
      const from = parseInt(rangeMatch[1], 10)
      const to = parseInt(rangeMatch[2], 10)
      if (from < 1 || to < from) return { tables: [], error: `Invalid range "${part}".` }
      if (to - from > 200) return { tables: [], error: `Range "${part}" is too large (max 200 at a time).` }
      for (let n = from; n <= to; n++) set.add(n)
      continue
    }

    const singleMatch = part.match(/^(\d+)$/)
    if (singleMatch) {
      const n = parseInt(singleMatch[1], 10)
      if (n < 1) return { tables: [], error: `Invalid table number "${part}".` }
      set.add(n)
      continue
    }

    return { tables: [], error: `Couldn't understand "${part}". Use numbers or ranges like 1-10.` }
  }

  if (set.size > 200) return { tables: [], error: 'Too many tables at once (max 200).' }

  return { tables: [...set].sort((a, b) => a - b), error: '' }
}

const parsedResult = computed(() => parseTableNumbers(tableNumbersInput.value))
const parsedTables = computed(() => parsedResult.value.tables)
const tableParseError = computed(() => parsedResult.value.error)

// --- Logo upload ---
const logoInput = ref<HTMLInputElement | null>(null)
const logoPreviewUrl = ref('')
const logoImage = ref<HTMLImageElement | null>(null)
const hasLogo = computed(() => !!logoImage.value)

function triggerLogoUpload() {
  logoInput.value?.click()
}

function onLogoSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  const url = URL.createObjectURL(file)
  const img = new Image()
  img.onload = () => {
    logoPreviewUrl.value = url
    logoImage.value = img
    if (config.errorCorrectionLevel !== 'H') config.errorCorrectionLevel = 'H'
    toast.success('Logo uploaded successfully.')
  }
  img.src = url
}

function removeLogo() {
  if (logoPreviewUrl.value) URL.revokeObjectURL(logoPreviewUrl.value)
  logoPreviewUrl.value = ''
  logoImage.value = null
  if (logoInput.value) logoInput.value.value = ''
}

// --- Core render: draws QR + optional logo + text onto a given canvas ---
async function renderQrToCanvas(canvas: HTMLCanvasElement, text: string, label?: string) {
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
  const labelHeight = label ? config.size * 0.12 : 0
  canvas.width = tempCanvas.width + padding * 2
  canvas.height = tempCanvas.height + padding * 2 + labelHeight

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = config.bgColor
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(tempCanvas, padding, padding)

  if (logoImage.value) {
    const logoSize = (tempCanvas.width * config.logoSizeRatio) / 100
    const x = padding + (tempCanvas.width - logoSize) / 2
    const y = padding + (tempCanvas.height - logoSize) / 2

    if (config.logoBacking) {
      const bPadding = logoSize * 0.12
      ctx.fillStyle = config.bgColor
      ctx.fillRect(x - bPadding, y - bPadding, logoSize + bPadding * 2, logoSize + bPadding * 2)
    }
    ctx.drawImage(logoImage.value, x, y, logoSize, logoSize)
  }

  if (label) {
    ctx.fillStyle = config.fgColor
    ctx.font = `bold ${labelHeight * 0.6}px "Inter", "Nokora", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, canvas.width / 2, tempCanvas.height + padding + labelHeight / 2)
  }
}

// --- Single mode ---
const previewCanvas = ref<HTMLCanvasElement | null>(null)

async function updateSinglePreview() {
  if (!config.menuUrl || !previewCanvas.value) return
  const label = config.includeLabel ? config.labelText : undefined
  await renderQrToCanvas(previewCanvas.value, config.menuUrl, label)
}

function downloadSingle() {
  if (!previewCanvas.value) return
  const link = document.createElement('a')
  link.download = 'menu-qr-code.png'
  link.href = previewCanvas.value.toDataURL('image/png')
  link.click()
  toast.success('QR Code downloaded.')
}

// --- Batch mode (per-table QR codes) ---
interface TableQr { table: number; dataUrl: string }
const tableCanvases = ref<TableQr[]>([])

function tableUrl(table: number) {
  const base = getPublicMenuUrl(slugInput.value)
  return `${base}?table=${table}`
}

async function updateBatchPreview() {
  if (!config.menuUrl || tableParseError.value) {
    tableCanvases.value = []
    return
  }

  isGenerating.value = true
  await nextTick()

  const results: TableQr[] = []
  for (const table of parsedTables.value) {
    const canvas = document.createElement('canvas')
    const label = config.includeLabel ? `Table ${table}` : undefined
    await renderQrToCanvas(canvas, tableUrl(table), label)
    results.push({ table, dataUrl: canvas.toDataURL('image/png') })
  }

  tableCanvases.value = results
  isGenerating.value = false
}

function downloadTable(item: TableQr) {
  const link = document.createElement('a')
  link.download = `table-${item.table}-qr-code.png`
  link.href = item.dataUrl
  link.click()
}

async function downloadAllBatch() {
  if (tableCanvases.value.length === 0) return
  toast.info(`Downloading ${tableCanvases.value.length} QR codes...`)
  for (const item of tableCanvases.value) {
    downloadTable(item)
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
}

function printBatch() {
  if (tableCanvases.value.length === 0) return

  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    toast.error('Please allow popups to print QR codes.')
  } else {
    const imagesHtml = tableCanvases.value
      .map(
        (item) => `
      <div class="qr-card">
        <img src="${item.dataUrl}" alt="Table ${item.table} QR" />
      </div>
    `,
      )
      .join('')

    printWindow.document.write(`
      <html>
        <head>
          <title>Print QR Codes</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Nokora:wght@100..900&display=swap');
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

    setTimeout(() => {
      printWindow.print()
    }, 500)
  }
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

// --- Reactivity: regenerate whenever relevant config changes ---
watch(
  () => [
    config.menuUrl,
    config.fgColor,
    config.bgColor,
    config.size,
    config.errorCorrectionLevel,
    config.logoSizeRatio,
    config.logoBacking,
    config.includeLabel,
    config.labelText,
    logoImage.value,
    batchMode.value,
    tableNumbersInput.value,
  ],
  async () => {
    await nextTick()
    if (batchMode.value) {
      await updateBatchPreview()
    } else {
      await updateSinglePreview()
    }
  },
  { immediate: false },
)

onMounted(() => {
  updateSinglePreview()
})
</script>