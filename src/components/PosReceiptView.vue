<!-- components/PosReceiptView.vue -->
<template>
  <div class="mb-4 flex items-center justify-between">
    <Button variant="ghost" size="sm" @click="emit('back')">← Back to builder</Button>
    <div class="flex gap-2">
        <Button variant="outline" size="sm" @click="handlePrint">
            <Printer class="size-4" /> Print
        </Button>
      <Button size="sm" @click="emit('download')"><Download class="size-4" /> Download PDF</Button>
    </div>
  </div>

  <div id="invoice-print-area" class="mx-auto w-full max-w-[400px] bg-white p-8 font-mono text-black shadow-xl print:max-w-none print:p-0 print:shadow-none">
    <div class="text-center">
      <h2 class="text-xl font-bold uppercase tracking-wide">{{ restaurant.name }}</h2>
      <p class="text-xs text-gray-600">{{ restaurant.address }}</p>
      <p class="text-xs text-gray-600">Tel: {{ restaurant.phone }}</p>
      <p class="text-xs text-gray-600">VAT/TIN: 002-8765-4321</p>
    </div>

    <div class="my-4 border-t border-dashed border-gray-400" />

    <div class="space-y-1 text-xs">
      <div class="flex justify-between"><span class="text-gray-600">Invoice No:</span><span class="font-semibold">{{ invoice.invoiceNo }}</span></div>
      <div class="flex justify-between"><span class="text-gray-600">Date:</span><span>{{ invoice.date }}</span></div>
      <div class="flex justify-between"><span class="text-gray-600">Server:</span><span>{{ serverName }}</span></div>
      <div class="flex justify-between"><span class="text-gray-600">Table:</span><span>{{ tableNumber }}</span></div>
      <div class="flex justify-between"><span class="text-gray-600">Payment:</span><span class="font-bold uppercase">{{ paymentMethod }}</span></div>
    </div>

    <div class="my-4 border-t border-dashed border-gray-400" />

    <div class="grid grid-cols-[1fr_40px_100px] gap-2 text-xs font-bold uppercase">
      <span>Item</span><span class="text-center">Qty</span><span class="text-right">Amount</span>
    </div>
    <div class="mt-2 border-t border-solid border-black" />

    <div class="text-xs">
      <div v-for="item in lineItems" :key="item.id" class="grid grid-cols-[1fr_40px_100px] gap-2 py-1">
        <div class="truncate">
          <p class="font-medium">{{ item.name }}</p>
          <p class="text-gray-500">@ {{ formatKhr(item.priceKhr) }}</p>
        </div>
        <span class="text-center">{{ item.qty }}</span>
        <span class="text-right font-medium">{{ formatKhr(item.qty * item.priceKhr) }}</span>
      </div>
    </div>

    <div class="my-2 border-t border-solid border-black" />

    <div class="space-y-1 text-xs">
      <div class="flex justify-between"><span>Subtotal:</span><span>{{ formatKhr(subtotalKhr) }}</span></div>
      <div class="flex justify-between"><span>VAT (10%):</span><span>{{ formatKhr(taxKhr) }}</span></div>
      <div class="flex justify-between text-gray-500"><span>Rounding Off:</span><span>{{ formatRounding(roundingAdjustment) }}</span></div>
    </div>

    <div class="my-2 border-t border-solid border-black" />

    <div class="flex justify-between text-base font-extrabold uppercase">
      <span>Total KHR</span><span>{{ formatKhr(payableTotal) }}</span>
    </div>

    <div class="my-4 border-t border-dashed border-gray-400" />

    <div class="flex flex-col items-center gap-2 text-center">
      <img :src="qrImageUrl" alt="KHQR Code" class="size-24" />
      <p class="text-xs font-bold uppercase tracking-wider text-green-600">*** PAID ***</p>
      <p class="text-xs text-gray-600">Scan QR to verify payment</p>
    </div>

    <div class="my-4 border-t border-dashed border-gray-400" />

    <div class="text-center text-xs">
      <p class="font-medium uppercase">Thank You For Dining With Us!</p>
      <p class="mt-1 text-gray-500">Powered by MenuGen Pro</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Printer, Download } from '@lucide/vue'
import type { LineItem, GeneratedInvoice } from '@/composables/useInvoiceBuilder'

const props = defineProps<{
  invoice: GeneratedInvoice
  lineItems: LineItem[]
  tableNumber: string
  serverName: string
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

const restaurant = { name: 'Mekong Table', address: '#12, St. 240, Phnom Penh, Cambodia', phone: '+855 12 345 678' }
const qrImageUrl = props.qrImageUrl ?? 'https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=KHQR-000-855-1234567890'
</script>

<style scoped>
@media print {
  body * { visibility: hidden; }
  #invoice-print-area, #invoice-print-area * { visibility: visible; }
  #invoice-print-area {
    position: absolute; left: 0; top: 0; width: 100%;
    padding: 0; margin: 0; box-shadow: none !important; font-size: 12px;
  }
}
</style>