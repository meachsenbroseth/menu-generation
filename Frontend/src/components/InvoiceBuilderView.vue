<!-- components/InvoiceBuilderView.vue -->
<template>
  <div class="flex items-center justify-between">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">{{ $t('invoice.title') }}</h1>
      <p class="text-sm text-muted-foreground">{{ $t('invoice.subtitle') }}</p>
    </div>
  </div>

  <!-- Both cards share fixed dimensions (576px + 380px, height 640px) so layout never shifts -->
  <div class="grid grid-cols-1 lg:grid-cols-[576px_380px] gap-6">
    <!-- ===================== Menu ===================== -->
    <Card class="flex h-[640px] w-full lg:w-[576px] shrink-0 flex-col overflow-hidden">
      <CardContent class="flex min-h-0 flex-1 flex-col gap-4 p-4">
        <div class="relative">
          <Search class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input v-model="b.searchQuery.value" :placeholder="$t('common.search')" class="pl-9" />
        </div>

        <div class="flex flex-wrap gap-2">
          <Badge
            v-for="cat in b.categories.value"
            :key="cat"
            :variant="b.activeCategory.value === cat ? 'default' : 'outline'"
            class="cursor-pointer capitalize transition-colors"
            @click="b.activeCategory.value = cat"
          >
            {{ cat }}
          </Badge>
        </div>

        <!-- Skeleton loading state -->
        <div v-if="b.isLoadingCatalog.value" class="flex min-h-0 flex-1 flex-col gap-2">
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

        <div v-else class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          <button
            v-for="item in b.filteredCatalog.value"
            :key="item.id"
            class="flex shrink-0 items-center justify-between rounded-lg border p-3 text-left text-sm transition-all hover:bg-accent/50 hover:shadow-sm"
            :class="{
              'border-primary bg-accent/30 ring-1 ring-primary/30': b.isAdded(item.id),
              'cursor-not-allowed opacity-50 hover:bg-transparent hover:shadow-none': !item.inStock,
            }"
            :disabled="!item.inStock"
            @click="b.addItem(item)"
          >
            <div class="flex min-w-0 items-center gap-3">
              <img
                v-if="item.image"
                :src="item.image"
                :alt="item.name"
                class="size-12 shrink-0 rounded-md object-cover"
                :class="{ 'grayscale': !item.inStock }"
              />
              <div v-else class="flex size-12 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground" :class="{ 'opacity-60': !item.inStock }">
                <Utensils class="size-5" />
              </div>
              <div class="min-w-0">
                <p class="truncate font-medium text-foreground" :class="{ 'line-through text-muted-foreground': !item.inStock }">
                  {{ item.name }}
                </p>
                <div class="mt-1 flex flex-wrap items-center gap-1">
                  <Badge variant="outline" class="text-xs font-normal text-muted-foreground capitalize">
                    {{ item.category }}
                  </Badge>
                  <Badge v-if="!item.inStock" variant="destructive" class="text-[10px] font-semibold">
                    {{ $t('invoice.outOfStock') }}
                  </Badge>
                </div>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <span class="font-semibold tabular-nums text-foreground">{{ b.formatKhr(item.priceKhr) }}</span>
              <div
                class="flex size-7 items-center justify-center rounded-full transition-transform active:scale-95"
                :class="item.inStock ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'"
              >
                <Ban v-if="!item.inStock" class="size-4" />
                <Plus v-else-if="!b.isAdded(item.id)" class="size-4" />
                <Check v-else class="size-4" />
              </div>
            </div>
          </button>

          <div v-if="!b.filteredCatalog.value.length" class="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <SearchX class="size-8 text-muted-foreground" />
            <p class="text-sm text-muted-foreground">{{ $t('invoice.noItemsMatch', { query: b.searchQuery.value }) }}</p>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- ===================== Order ===================== -->
    <Card class="flex h-[640px] w-full lg:w-[380px] shrink-0 flex-col overflow-hidden">
      <CardContent class="flex min-h-0 flex-1 flex-col gap-4 p-4">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">{{ $t('invoice.orderItems') }}</h3>
          <Button v-if="b.lineItems.value.length" variant="ghost" size="sm" class="text-destructive hover:text-destructive" @click="b.clearOrder">
            <Trash2 class="mr-1 size-3.5" /> {{ $t('common.delete') }}
          </Button>
        </div>

        <div class="grid gap-1.5">
          <Label for="payment" class="text-xs">{{ $t('invoice.paymentMethod') }}</Label>
          <Select v-model="b.paymentMethod.value">
            <SelectTrigger id="payment" class="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="KHQR">{{ $t('invoice.khqr') }}</SelectItem>
              <SelectItem value="Cash">{{ $t('invoice.cash') }}</SelectItem>
              <SelectItem value="Card">{{ $t('invoice.card') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div class="grid gap-1.5">
            <Label for="table" class="text-xs">{{ $t('invoice.tableNo') }}</Label>
            <Input id="table" v-model="b.tableNumber.value" placeholder="e.g. 4" class="h-9" />
          </div>
          <div class="grid gap-1.5">
            <Label for="server" class="text-xs">{{ $t('invoice.server') }}</Label>
            <Input id="server" v-model="b.serverName.value" placeholder="e.g. Sokha" class="h-9" />
          </div>
        </div>

        <!-- Out-of-stock warning for items already in the draft -->
        <div
          v-if="b.hasOutOfStockInDraft.value"
          class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertTriangle class="mt-0.5 size-3.5 shrink-0" />
          <div class="space-y-0.5">
            <p class="font-semibold">{{ $t('invoice.outOfStock') }}</p>
            <p>{{ $t('invoice.outOfStockWarning') }}</p>
          </div>
        </div>

        <Separator />

        <!-- Fixed region: both branches fill the same flex space so the
             card doesn't resize between empty / items / scrollable states. -->
        <div v-if="b.lineItems.value.length" class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          <div
            v-for="item in b.lineItems.value"
            :key="item.id"
            class="flex shrink-0 items-center gap-2 rounded-md border p-2 text-sm"
            :class="{ 'border-destructive/40 bg-destructive/5': b.isLineItemOutOfStock(item) }"
          >
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ item.name }}</p>
              <p class="text-xs text-muted-foreground">{{ b.formatKhr(item.priceKhr) }} {{ $t('common.each') }}</p>
              <p v-if="b.isLineItemOutOfStock(item)" class="text-xs font-semibold text-destructive">
                {{ $t('invoice.outOfStock') }}
              </p>
            </div>
            <div class="flex items-center gap-1">
              <Button variant="outline" size="icon" class="size-6" aria-label="Decrease quantity" @click="b.decrementQty(item.id)">
                <Minus class="size-3" />
              </Button>
              <input
                type="number"
                min="1"
                :value="item.qty"
                class="h-6 w-10 rounded border bg-transparent text-center text-sm tabular-nums focus:outline-none focus:ring-1 focus:ring-ring"
                @change="b.setQty(item.id, Number(($event.target as HTMLInputElement).value))"
              />
              <Button variant="outline" size="icon" class="size-6" aria-label="Increase quantity" @click="b.incrementQty(item.id)">
                <Plus class="size-3" />
              </Button>
            </div>
            <span class="w-24 shrink-0 text-right font-medium tabular-nums">{{ b.formatKhr(item.qty * item.priceKhr) }}</span>
          </div>
        </div>
        <div v-else class="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center">
          <FileText class="size-8 text-muted-foreground/50" />
          <p class="text-sm text-muted-foreground">{{ $t('invoice.noItemsAdded') }}</p>
          <p class="text-xs text-muted-foreground/70">{{ $t('invoice.clickItemsToStart') }}</p>
        </div>

        <template v-if="b.lineItems.value.length">
          <Separator />
          <div class="flex flex-col gap-1.5 rounded-lg bg-muted/50 p-3 text-sm tabular-nums">
            <div class="flex justify-between text-muted-foreground"><span>{{ $t('invoice.subtotal') }}</span><span>{{ b.formatKhr(b.subtotalKhr.value) }}</span></div>
            <div class="mt-1 flex justify-between border-t border-border pt-1.5 text-base font-bold text-foreground"><span>{{ $t('common.total') }}</span><span>{{ b.formatKhr(b.totalKhr.value) }}</span></div>
          </div>
        </template>

        <Button
          :disabled="!b.canGenerate.value || b.isSubmitting.value"
          size="lg"
          class="mt-auto w-full shrink-0"
          @click="b.generateInvoice"
        >
          <Loader2 v-if="b.isSubmitting.value" class="mr-2 size-4 animate-spin" />
          <FileText v-else class="mr-2 size-4" />
          {{ b.isSubmitting.value ? $t('common.loading') : $t('invoice.completeAndPrint') }}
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
import {
  Plus,
  Minus,
  Trash2,
  Search,
  SearchX,
  Check,
  FileText,
  Loader2,
  Utensils,
  Ban,
  AlertTriangle,
} from '@lucide/vue'
import { useInvoiceBuilder } from '@/composables/useInvoiceBuilder'

const props = defineProps<{ builder: ReturnType<typeof useInvoiceBuilder> }>()
const b = props.builder
</script>
