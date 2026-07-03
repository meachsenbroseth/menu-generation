<template>
  <div class="mx-auto flex max-w-4xl flex-col gap-4">
    <!-- ============ BUILDER VIEW ============ -->
    <template v-if="!generatedInvoice">
      <div>
        <h1 class="text-2xl font-semibold">Generate Invoice</h1>
        <p class="text-sm text-muted-foreground">Add items from the menu and generate a receipt.</p>
      </div>

      <div class="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <!-- Item picker -->
        <Card>
          <CardContent class="flex flex-col gap-3 p-4">
            <div class="relative">
              <Search class="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input v-model="searchQuery" placeholder="Search menu items..." class="pl-8" />
            </div>

            <div class="flex max-h-96 flex-col gap-1 overflow-y-auto">
              <button
                v-for="item in filteredCatalog"
                :key="item.id"
                class="flex items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                @click="addItem(item)"
              >
                <div>
                  <p class="font-medium">{{ item.name }}</p>
                  <Badge variant="outline" class="mt-0.5 text-xs font-normal text-muted-foreground">
                    {{ item.category }}
                  </Badge>
                </div>
                <div class="flex items-center gap-2">
                  <span class="font-medium">{{ formatUsd(item.priceUsd) }}</span>
                  <Plus class="size-4 text-primary" />
                </div>
              </button>

              <p v-if="!filteredCatalog.length" class="py-6 text-center text-sm text-muted-foreground">
                No items match "{{ searchQuery }}"
              </p>
            </div>
          </CardContent>
        </Card>

        <!-- Order summary / builder -->
        <Card>
          <CardContent class="flex flex-col gap-4 p-4">
            <div class="grid grid-cols-2 gap-3">
              <div class="grid gap-1.5">
                <Label for="table">Table</Label>
                <Input id="table" v-model="tableNumber" />
              </div>
              <div class="grid gap-1.5">
                <Label for="server">Server</Label>
                <Input id="server" v-model="serverName" />
              </div>
              <div class="col-span-2 grid gap-1.5">
                <Label for="payment">Payment method</Label>
                <Select v-model="paymentMethod">
                  <SelectTrigger id="payment">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="KHQR">KHQR</SelectItem>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="Card">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            <div v-if="lineItems.length" class="flex flex-col gap-2">
              <div
                v-for="item in lineItems"
                :key="item.id"
                class="flex items-center gap-2 text-sm"
              >
                <div class="min-w-0 flex-1">
                  <p class="truncate font-medium">{{ item.name }}</p>
                  <p class="text-xs text-muted-foreground">{{ formatUsd(item.priceUsd) }} each</p>
                </div>

                <div class="flex items-center gap-1">
                  <Button variant="outline" size="icon" class="size-6" @click="decrementQty(item.id)">
                    <Minus class="size-3" />
                  </Button>
                  <span class="w-5 text-center text-sm">{{ item.qty }}</span>
                  <Button variant="outline" size="icon" class="size-6" @click="incrementQty(item.id)">
                    <Plus class="size-3" />
                  </Button>
                </div>

                <span class="w-16 text-right font-medium">{{ formatUsd(item.qty * item.priceUsd) }}</span>

                <Button
                  variant="ghost"
                  size="icon"
                  class="size-6 text-muted-foreground hover:text-destructive"
                  @click="removeLineItem(item.id)"
                >
                  <Trash2 class="size-3.5" />
                </Button>
              </div>
            </div>

            <div v-else class="flex flex-col items-center gap-1 py-8 text-center">
              <FileText class="size-6 text-muted-foreground" />
              <p class="text-sm text-muted-foreground">No items added yet</p>
            </div>

            <Separator v-if="lineItems.length" />

            <div v-if="lineItems.length" class="flex flex-col gap-1.5 text-sm">
              <div class="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{{ formatUsd(subtotalUsd) }}</span>
              </div>
              <div class="flex justify-between text-muted-foreground">
                <span>VAT (10%)</span>
                <span>{{ formatUsd(taxUsd) }}</span>
              </div>
              <div class="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{{ formatUsd(totalUsd) }}</span>
              </div>
              <div class="flex justify-between text-xs text-muted-foreground">
                <span>Approx. in KHR</span>
                <span>{{ formatKhr(totalKhr) }}</span>
              </div>
            </div>

            <Button :disabled="!lineItems.length" @click="generateInvoice">
              <FileText class="size-4" />
              Generate Invoice
            </Button>
          </CardContent>
        </Card>
      </div>
    </template>

    <!-- ============ GENERATED INVOICE VIEW ============ -->
    <template v-else>
      <div class="flex items-center justify-between">
        <Button variant="ghost" size="sm" @click="backToBuilder">
          ← Back to builder
        </Button>
        <div class="flex gap-2">
          <Button variant="outline" size="sm" @click="printInvoice">
            <Printer class="size-4" />
            Print
          </Button>
          <Button size="sm" @click="downloadInvoice">
            <Download class="size-4" />
            Download PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent class="flex flex-col gap-6 p-8">
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-3">
              <div class="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Store class="size-5" />
              </div>
              <div>
                <p class="font-semibold">{{ restaurant.name }}</p>
                <p class="text-sm text-muted-foreground">{{ restaurant.address }}</p>
                <p class="text-sm text-muted-foreground">{{ restaurant.phone }}</p>
              </div>
            </div>

            <div class="text-right">
              <p class="text-xs text-muted-foreground">Invoice</p>
              <p class="font-mono text-sm font-medium">{{ generatedInvoice.invoiceNo }}</p>
              <Badge class="mt-1">Paid</Badge>
            </div>
          </div>

          <Separator />

          <div class="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <p class="text-xs text-muted-foreground">Date</p>
              <p class="font-medium">{{ generatedInvoice.date }}</p>
            </div>
            <div>
              <p class="text-xs text-muted-foreground">Table</p>
              <p class="font-medium">{{ tableNumber }}</p>
            </div>
            <div>
              <p class="text-xs text-muted-foreground">Server</p>
              <p class="font-medium">{{ serverName }}</p>
            </div>
            <div>
              <p class="text-xs text-muted-foreground">Payment</p>
              <p class="font-medium">{{ paymentMethod }}</p>
            </div>
          </div>

          <Separator />

          <div class="flex flex-col gap-3">
            <div class="grid grid-cols-[1fr_auto_auto] gap-4 text-xs font-medium text-muted-foreground">
              <span>Item</span>
              <span class="text-center">Qty</span>
              <span class="text-right">Total</span>
            </div>
            <div
              v-for="item in lineItems"
              :key="item.id"
              class="grid grid-cols-[1fr_auto_auto] items-center gap-4 text-sm"
            >
              <div>
                <p class="font-medium">{{ item.name }}</p>
                <p class="text-xs text-muted-foreground">{{ formatUsd(item.priceUsd) }} each</p>
              </div>
              <span class="text-center text-muted-foreground">{{ item.qty }}</span>
              <span class="text-right font-medium">{{ formatUsd(item.qty * item.priceUsd) }}</span>
            </div>
          </div>

          <Separator />

          <div class="flex flex-col gap-2 self-end text-sm sm:w-64">
            <div class="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>{{ formatUsd(subtotalUsd) }}</span>
            </div>
            <div class="flex justify-between text-muted-foreground">
              <span>VAT (10%)</span>
              <span>{{ formatUsd(taxUsd) }}</span>
            </div>
            <Separator />
            <div class="flex justify-between text-base font-semibold">
              <span>Total</span>
              <span>{{ formatUsd(totalUsd) }}</span>
            </div>
            <div class="flex justify-between text-xs text-muted-foreground">
              <span>Approx. in KHR</span>
              <span>{{ formatKhr(totalKhr) }}</span>
            </div>
          </div>

          <Separator />

          <p class="text-center text-xs text-muted-foreground">
            Thank you for dining with {{ restaurant.name }}. Powered by MenuGen Pro.
          </p>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from 'vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Plus,
  Minus,
  Trash2,
  Printer,
  Download,
  Store,
  FileText,
  Search,
} from '@lucide/vue'

interface MenuItem {
  id: string
  name: string
  category: string
  priceUsd: number
}

interface LineItem extends MenuItem {
  qty: number
}

// --- Dummy menu catalog (would come from your Pinia menu store) ---
const menuCatalog: MenuItem[] = [
  { id: '1', name: 'Khmer Spring Rolls', category: 'Appetizers', priceUsd: 6.5 },
  { id: '2', name: 'Crispy Fried Calamari', category: 'Appetizers', priceUsd: 8.0 },
  { id: '3', name: 'Lok Lak', category: 'Main Course', priceUsd: 7.5 },
  { id: '4', name: 'Amok Trey', category: 'Main Course', priceUsd: 8.5 },
  { id: '5', name: 'Khmer Red Curry', category: 'Main Course', priceUsd: 6.25 },
  { id: '6', name: 'Sticky Rice with Mango', category: 'Desserts', priceUsd: 3.5 },
  { id: '7', name: 'Iced Coffee', category: 'Drinks', priceUsd: 2.0 },
  { id: '8', name: 'Sugarcane Juice', category: 'Drinks', priceUsd: 1.75 },
]

const restaurant = {
  name: 'Mekong Table',
  address: '#12, St. 240, Phnom Penh, Cambodia',
  phone: '+855 12 345 678',
}

// --- Builder state ---
const searchQuery = ref('')
const lineItems = ref<LineItem[]>([])

const filteredCatalog = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return menuCatalog
  return menuCatalog.filter((item) => item.name.toLowerCase().includes(q))
})

function addItem(item: MenuItem) {
  const existing = lineItems.value.find((li) => li.id === item.id)
  if (existing) {
    existing.qty++
  } else {
    lineItems.value.push({ ...item, qty: 1 })
  }
}

function incrementQty(id: string) {
  const item = lineItems.value.find((li) => li.id === id)
  if (item) item.qty++
}

function decrementQty(id: string) {
  const item = lineItems.value.find((li) => li.id === id)
  if (!item) return
  item.qty--
  if (item.qty <= 0) removeLineItem(id)
}

function removeLineItem(id: string) {
  lineItems.value = lineItems.value.filter((li) => li.id !== id)
}

// --- Order details ---
const tableNumber = ref('Table 5')
const serverName = ref('Sok Dara')
const paymentMethod = ref('KHQR')

// --- Totals ---
const exchangeRate = 4000
const taxRate = 0.1

const subtotalUsd = computed(() =>
  lineItems.value.reduce((sum, item) => sum + item.qty * item.priceUsd, 0)
)
const taxUsd = computed(() => subtotalUsd.value * taxRate)
const totalUsd = computed(() => subtotalUsd.value + taxUsd.value)
const totalKhr = computed(() => Math.round(totalUsd.value * exchangeRate))

function formatUsd(value: number) {
  return `$${value.toFixed(2)}`
}
function formatKhr(value: number) {
  return `${value.toLocaleString('en-US')} KHR`
}

// --- Generation ---
const generatedInvoice = ref<{
  invoiceNo: string
  date: string
} | null>(null)

function generateInvoice() {
  if (lineItems.value.length === 0) return
  const now = new Date()
  const invoiceNo = `INV-${now.getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`
  generatedInvoice.value = {
    invoiceNo,
    date: now.toLocaleString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }),
  }
}

function backToBuilder() {
  generatedInvoice.value = null
}

function printInvoice() {
  window.print()
}

function downloadInvoice() {
  // TODO: call backend endpoint to generate/download PDF receipt
  console.log('Download invoice:', generatedInvoice.value?.invoiceNo)
}
</script>