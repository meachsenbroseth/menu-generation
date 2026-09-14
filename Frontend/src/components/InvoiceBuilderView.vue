<!-- components/InvoiceBuilderView.vue -->
<template>
  <div class="flex items-center justify-between">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Generate Invoice</h1>
      <p class="text-sm text-muted-foreground">Add items from the menu and generate a receipt.</p>
    </div>
  </div>

  <div class="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
    <Card class="flex flex-col">
      <CardContent class="flex flex-col gap-4 p-4">
        <div class="relative">
          <Search class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input v-model="b.searchQuery.value" placeholder="Search menu items..." class="pl-9" />
        </div>

        <div class="flex flex-wrap gap-2">
          <Badge
            v-for="cat in b.categories.value"
            :key="cat"
            :variant="b.activeCategory.value === cat ? 'default' : 'outline'"
            class="cursor-pointer capitalize"
            @click="b.activeCategory.value = cat"
          >
            {{ cat }}
          </Badge>
        </div>

        <!-- Skeleton loading state -->
        <div v-if="b.isLoadingCatalog.value" class="flex flex-col gap-2">
          <div v-for="i in 4" :key="i" class="flex items-center justify-between rounded-lg border p-3">
            <div class="flex items-center gap-3">
              <Skeleton class="size-12 rounded-md" />
              <div class="space-y-1">
                <Skeleton class="h-4 w-28" />
                <Skeleton class="h-3 w-16" />
              </div>
            </div>
            <Skeleton class="h-4 w-16" />
          </div>
        </div>

        <div v-else class="flex max-h-[55vh] flex-col gap-2 overflow-y-auto pr-2">
          <button
            v-for="item in b.filteredCatalog.value"
            :key="item.id"
            class="flex items-center justify-between rounded-lg border p-3 text-left text-sm transition-colors hover:bg-accent/50 hover:shadow-sm"
            :class="{ 'border-primary bg-accent/30': b.isAdded(item.id) }"
            @click="b.addItem(item)"
          >
            <div class="flex items-center gap-3">
              <img v-if="item.image" :src="item.image" :alt="item.name" class="size-12 rounded-md object-cover" />
              <div v-else class="flex size-12 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                <Utensils class="size-5" />
              </div>
              <div>
                <p class="font-medium text-foreground">{{ item.name }}</p>
                <Badge variant="outline" class="mt-1 text-xs font-normal text-muted-foreground capitalize">
                  {{ item.category }}
                </Badge>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-semibold text-foreground">{{ b.formatKhr(item.priceKhr) }}</span>
              <div class="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Plus v-if="!b.isAdded(item.id)" class="size-4" />
                <Check v-else class="size-4" />
              </div>
            </div>
          </button>

          <div v-if="!b.filteredCatalog.value.length" class="flex flex-col items-center gap-2 py-10 text-center">
            <SearchX class="size-8 text-muted-foreground" />
            <p class="text-sm text-muted-foreground">No items match "{{ b.searchQuery.value }}"</p>
          </div>
        </div>
      </CardContent>
    </Card>

    <Card class="flex flex-col">
      <CardContent class="flex flex-1 flex-col gap-4 p-4">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Order Details</h3>
          <Button v-if="b.lineItems.value.length" variant="ghost" size="sm" class="text-destructive hover:text-destructive" @click="b.clearOrder">
            <Trash2 class="mr-1 size-3.5" /> Clear
          </Button>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="grid gap-1.5">
            <Label for="table" class="text-xs">Table No. *</Label>
            <Input id="table" v-model="b.tableNumber.value" placeholder="e.g. Table 5" class="h-9" />
          </div>
          <div class="grid gap-1.5">
            <Label for="server" class="text-xs">Server *</Label>
            <Input id="server" v-model="b.serverName.value" placeholder="e.g. Sok Dara" class="h-9" />
          </div>
          <div class="col-span-2 grid gap-1.5">
            <Label for="payment" class="text-xs">Payment method</Label>
            <Select v-model="b.paymentMethod.value">
              <SelectTrigger id="payment" class="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="KHQR">KHQR</SelectItem>
                <SelectItem value="Cash">Cash</SelectItem>
                <SelectItem value="Card">Card</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        <div v-if="b.lineItems.value.length" class="flex flex-1 flex-col gap-2 overflow-y-auto max-h-[26vh] pr-1">
          <div v-for="item in b.lineItems.value" :key="item.id" class="flex items-center gap-2 rounded-md border p-2 text-sm">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ item.name }}</p>
              <p class="text-xs text-muted-foreground">{{ b.formatKhr(item.priceKhr) }} each</p>
            </div>
            <div class="flex items-center gap-1">
              <Button variant="outline" size="icon" class="size-6" aria-label="Decrease quantity" @click="b.decrementQty(item.id)">
                <Minus class="size-3" />
              </Button>
              <input
                type="number"
                min="1"
                :value="item.qty"
                class="h-6 w-10 rounded border text-center text-sm"
                @change="b.setQty(item.id, Number(($event.target as HTMLInputElement).value))"
              />
              <Button variant="outline" size="icon" class="size-6" aria-label="Increase quantity" @click="b.incrementQty(item.id)">
                <Plus class="size-3" />
              </Button>
            </div>
            <span class="w-24 text-right font-medium">{{ b.formatKhr(item.qty * item.priceKhr) }}</span>
          </div>
        </div>
        <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
          <FileText class="size-8 text-muted-foreground/50" />
          <p class="text-sm text-muted-foreground">No items added yet</p>
          <p class="text-xs text-muted-foreground/70">Click items on the left to start an order.</p>
        </div>

        <template v-if="b.lineItems.value.length">
          <Separator />
          <div class="flex flex-col gap-1.5 text-sm">
            <div class="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{{ b.formatKhr(b.subtotalKhr.value) }}</span></div>
            <div class="flex justify-between text-muted-foreground"><span>VAT (10%)</span><span>{{ b.formatKhr(b.taxKhr.value) }}</span></div>
            <div class="mt-1 flex justify-between text-base font-bold text-foreground"><span>Total</span><span>{{ b.formatKhr(b.totalKhr.value) }}</span></div>
          </div>
        </template>

        <p v-if="b.lineItems.value.length && !b.canGenerate.value" class="text-xs text-destructive">
          Table No. and Server are required.
        </p>

        <Button
          :disabled="!b.canGenerate.value || b.isSubmitting.value"
          size="lg"
          class="w-full"
          @click="b.generateInvoice"
        >
          <Loader2 v-if="b.isSubmitting.value" class="mr-2 size-4 animate-spin" />
          <FileText v-else class="mr-2 size-4" />
          {{ b.isSubmitting.value ? 'Generating Invoice...' : 'Generate Invoice' }}
        </Button>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Minus, Trash2, Search, SearchX, Check, FileText, Loader2, Utensils } from '@lucide/vue'
import { useInvoiceBuilder } from '@/composables/useInvoiceBuilder'

const props = defineProps<{ builder: ReturnType<typeof useInvoiceBuilder> }>()
const b = props.builder
</script>