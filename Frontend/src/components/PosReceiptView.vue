<!-- components/PosReceiptView.vue -->
<template>
  <div class="mx-auto flex w-[380px] max-w-full flex-col">
    <!-- Toolbar (screen only) -->
    <div class="mb-4 flex items-center justify-between print:hidden">
      <Button variant="ghost" size="sm" type="button" @click="emit('back')">
        ← Back to builder
      </Button>
      <div class="flex gap-2">
        <Button variant="outline" size="sm" type="button" @click="handlePrint">
          <Printer class="size-4" /> Print
        </Button>
        <Button size="sm" type="button" @click="emit('download')">
          <Download class="size-4" /> Download PDF
        </Button>
      </div>
    </div>

    <!-- Fixed-size receipt -->
    <div class="w-[380px] max-w-full print:m-0 print:w-full">
      <div
        id="invoice-print-area"
        class="flex h-[640px] w-[380px] max-w-full flex-col overflow-hidden rounded-md bg-white font-mono text-black shadow-[0_1px_2px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.12)] ring-1 ring-black/5 print:h-auto print:w-full print:overflow-visible print:rounded-none print:p-0 print:pt-4 print:shadow-none print:ring-0"
      >
      <!-- Store header -->
      <div class="shrink-0 px-6 pt-8 text-center">
        <div class="mx-auto mb-2.5 flex size-10 items-center justify-center rounded-full border-2 border-black">
          <ReceiptText class="size-5" />
        </div>
        <h2 class="text-[15px] font-bold uppercase leading-tight tracking-[0.12em]">
          {{ invoice.restaurantNameSnapshot || '—' }}
        </h2>
        <p v-if="invoice.restaurantAddressSnapshot" class="mt-1 text-[10px] leading-snug text-gray-500">
          {{ invoice.restaurantAddressSnapshot }}
        </p>
        <p v-if="invoice.restaurantPhoneSnapshot" class="text-[10px] text-gray-500">
          Tel: {{ invoice.restaurantPhoneSnapshot }}
        </p>
        <p v-if="invoice.restaurantTaxIdSnapshot" class="text-[10px] text-gray-500">
          VAT/TIN: {{ invoice.restaurantTaxIdSnapshot }}
        </p>
      </div>

      <div class="mx-6 my-3 shrink-0 border-t border-dashed border-gray-300" />

      <!-- Meta -->
      <div class="shrink-0 space-y-1.5 px-6 text-[11px]">
        <div class="flex justify-between gap-4">
          <span class="text-gray-500">Invoice No:</span>
          <span class="font-semibold tracking-wide">{{ invoice.invoiceNo }}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-gray-500">Date:</span>
          <span>{{ invoice.date }}</span>
        </div>
        <div v-if="tableNumber" class="flex justify-between gap-4">
          <span class="text-gray-500">Table:</span>
          <span>{{ tableNumber }}</span>
        </div>
        <div v-if="serverName" class="flex justify-between gap-4">
          <span class="text-gray-500">Server:</span>
          <span>{{ serverName }}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-gray-500">Payment:</span>
          <span class="rounded-sm bg-black px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
            {{ paymentMethod }}
          </span>
        </div>
      </div>

      <div class="mx-6 my-3 shrink-0 border-t border-dashed border-gray-300" />

      <!-- Line items: fixed region, scrolls internally -->
      <div class="flex min-h-0 flex-1 flex-col px-6">
        <div class="grid shrink-0 grid-cols-[1fr_36px_88px] gap-2 text-[10px] font-bold uppercase tracking-wide text-gray-500">
          <span>Item</span>
          <span class="text-center">Qty</span>
          <span class="text-right">Amount</span>
        </div>
        <div class="mt-1.5 shrink-0 border-t-2 border-solid border-black" />

        <div class="scroll-area min-h-0 flex-1 overflow-y-auto py-0.5 text-[11px]">
          <div
            v-for="item in lineItems"
            :key="item.id"
            class="grid grid-cols-[1fr_36px_88px] items-center gap-2 border-b border-dotted border-gray-200 py-2"
          >
            <div class="min-w-0">
              <p class="truncate font-medium">{{ item.name }}</p>
              <p class="text-[10px] text-gray-400">@ {{ formatKhr(item.priceKhr) }}</p>
            </div>
            <span class="text-center tabular-nums">{{ item.qty }}</span>
            <span class="text-right font-medium tabular-nums">{{ formatKhr(item.qty * item.priceKhr) }}</span>
          </div>
        </div>

        <div class="mt-1.5 shrink-0 border-t border-solid border-black" />
      </div>

      <!-- Totals (pinned above footer) -->
      <div class="shrink-0 space-y-1.5 px-6 pt-2.5 text-[11px] tabular-nums">
        <div class="flex justify-between text-gray-600">
          <span>Subtotal:</span>
          <span>{{ formatKhr(subtotalKhr) }}</span>
        </div>
        <div class="flex justify-between text-gray-600">
          <span>VAT (10%):</span>
          <span>{{ formatKhr(taxKhr) }}</span>
        </div>
        <div class="flex justify-between text-gray-400">
          <span>Rounding Off:</span>
          <span>{{ formatRounding(roundingAdjustment) }}</span>
        </div>
      </div>

      <div class="mx-6 my-2.5 shrink-0 border-t-2 border-solid border-black" />

      <div class="flex shrink-0 items-baseline justify-between px-6">
        <span class="text-[13px] font-extrabold uppercase tracking-wide">Total KHR</span>
        <span class="text-xl font-extrabold tracking-tight tabular-nums">{{ formatKhr(payableTotal) }}</span>
      </div>

      <!-- Footer -->
      <div class="mt-auto shrink-0 px-6 pb-7 pt-3 text-center text-[11px]">
        <div class="mb-3 border-t border-dashed border-gray-300" />
        <div v-if="qrImageUrl" class="mb-3 flex justify-center">
          <div class="rounded-md border border-gray-200 p-2">
            <img :src="qrImageUrl" alt="Payment QR" class="size-24 object-contain" />
          </div>
        </div>
        <p class="font-bold uppercase tracking-wide">Thank You For Dining With Us!</p>
        <p class="mt-1 text-[10px] text-gray-400">Powered by {{ appName }}</p>
        <div class="mx-auto mt-3 flex h-8 w-3/4 items-stretch justify-center gap-[2px]" aria-hidden="true">
          <span v-for="(w, i) in barcodeBars" :key="i" class="bg-black" :style="{ width: w + 'px' }" />
        </div>
        <p class="mt-1 text-[10px] tracking-[0.35em] text-gray-400">{{ invoice.invoiceNo }}</p>
      </div>
    </div>
  </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { Printer, Download, ReceiptText } from '@lucide/vue'
import type { LineItem, GeneratedInvoice } from '@/composables/useInvoiceBuilder'

const props = defineProps<{
  invoice: GeneratedInvoice
  lineItems: LineItem[]
  tableNumber?: string
  serverName?: string
  paymentMethod: string
  subtotalKhr: number
  taxKhr: number
  payableTotal: number
  roundingAdjustment: number
  formatKhr: (v: number) => string
  formatRounding: (v: number) => string
  qrImageUrl?: string
}>()

function handlePrint() {
  window.print()
}

const emit = defineEmits<{ back: []; download: [] }>()

const appName = import.meta.env.VITE_APP_NAME

// Deterministic decorative barcode derived from the invoice number (display-only)
const barcodeBars = computed(() =>
  [...props.invoice.invoiceNo].flatMap((ch) => {
    const code = ch.charCodeAt(0)
    return [code % 3 === 0 ? 3 : 1, code % 2 === 0 ? 2 : 1]
  }),
)
</script>

<style scoped>
.scroll-area {
  scrollbar-width: thin;
  scrollbar-color: #c9c9c9 transparent;
}
.scroll-area::-webkit-scrollbar {
  width: 4px;
}
.scroll-area::-webkit-scrollbar-thumb {
  background: #c9c9c9;
  border-radius: 2px;
}

@media print {
  @page {
    size: 80mm auto;
    margin: 0;
  }

  body * {
    visibility: hidden;
  }

  #invoice-print-area,
  #invoice-print-area * {
    visibility: visible;
  }

  #invoice-print-area {
    position: absolute;
    left: 0;
    top: 0;
    width: 80mm !important;
    max-width: 80mm !important;
    height: auto !important;
    overflow: visible !important;
    padding: 4mm 3mm !important;
    margin: 0 !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    font-size: 12px;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }

  .scroll-area {
    overflow: visible !important;
  }
}
</style>