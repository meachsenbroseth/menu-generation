<!-- views/dashboard.vue -->
<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
    <!-- Header -->
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p class="text-sm text-muted-foreground">
          Overview of your restaurant's daily sales, menu catalog, and recent orders.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          class="h-9 gap-1.5"
          :disabled="isLoading"
          aria-label="Refresh dashboard data"
          @click="loadDashboard"
        >
          <RefreshCw class="size-3.5" :class="{ 'animate-spin': isLoading }" />
          <span>Refresh</span>
        </Button>
        <Button as-child size="sm" class="h-9 gap-1.5 shadow-xs">
          <RouterLink to="/invoice">
            <Receipt class="size-3.5" />
            <span>Open POS</span>
          </RouterLink>
        </Button>
      </div>
    </div>

    <!-- Error state -->
    <div
      v-if="error"
      role="alert"
      class="flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
    >
      <div class="flex items-center gap-2">
        <AlertCircle class="size-4 shrink-0" />
        <span>{{ error }}</span>
      </div>
      <Button variant="outline" size="sm" class="h-8 border-destructive/30 hover:bg-destructive/20" @click="loadDashboard">
        Retry
      </Button>
    </div>

    <!-- Loading Skeleton State -->
    <div v-if="isLoading" class="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
      <!-- 4 Stat Cards Skeletons -->
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card v-for="i in 4" :key="i">
          <CardHeader class="flex flex-row items-center justify-between pb-2 space-y-0">
            <Skeleton class="h-4 w-24" />
            <Skeleton class="size-8 rounded-lg" />
          </CardHeader>
          <CardContent class="flex flex-col gap-1.5">
            <Skeleton class="h-7 w-28" />
            <Skeleton class="h-3.5 w-36" />
          </CardContent>
        </Card>
      </div>

      <!-- Trend Chart & Top Items Skeletons -->
      <div class="grid gap-6 lg:grid-cols-7">
        <Card class="lg:col-span-4">
          <CardHeader>
            <Skeleton class="h-5 w-40" />
            <Skeleton class="h-4 w-56" />
          </CardHeader>
          <CardContent>
            <Skeleton class="h-64 w-full rounded-md" />
          </CardContent>
        </Card>

        <Card class="lg:col-span-3">
          <CardHeader>
            <Skeleton class="h-5 w-36" />
            <Skeleton class="h-4 w-48" />
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div v-for="i in 5" :key="i" class="flex items-center gap-3">
              <Skeleton class="size-7 rounded-md" />
              <div class="flex-1 space-y-1">
                <Skeleton class="h-4 w-28" />
                <Skeleton class="h-3 w-16" />
              </div>
              <Skeleton class="h-6 w-14 rounded-full" />
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Recent Invoices Skeleton -->
      <Card>
        <CardHeader>
          <Skeleton class="h-5 w-36" />
          <Skeleton class="h-4 w-52" />
        </CardHeader>
        <CardContent class="flex flex-col gap-3">
          <Skeleton v-for="i in 3" :key="i" class="h-12 w-full rounded-md" />
        </CardContent>
      </Card>
    </div>

    <!-- Loaded Content -->
    <div v-else-if="summary" class="flex flex-col gap-6">
      <!-- Brand-New Restaurant Welcome Banner (if 0 items & 0 invoices) -->
      <Card
        v-if="summary.totalMenuItems === 0 && summary.todayInvoiceCount === 0 && summary.recentInvoices.length === 0"
        class="dashboard-enter border-primary/20 bg-gradient-to-r from-primary/5 via-primary/10 to-transparent shadow-sm"
      >
        <CardContent class="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <div class="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                <Sparkles class="size-4 text-primary" />
              </div>
              <h2 class="text-base font-semibold text-foreground">Welcome to MenuGen Pro!</h2>
            </div>
            <p class="text-sm text-muted-foreground">
              Ready to add more flavor? Create your first categories and dishes to start taking customer orders.
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <Button as-child size="sm">
              <RouterLink to="/menu">
                <Plus class="mr-1.5 size-4" />
                Add Menu Items
              </RouterLink>
            </Button>
            <Button as-child variant="outline" size="sm">
              <RouterLink to="/settings">Settings</RouterLink>
            </Button>
          </div>
        </CardContent>
      </Card>

      <!-- Stat Cards Row -->
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <!-- Card 1: Today's Revenue -->
        <Card class="stat-card group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div class="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-500/0 via-emerald-500/60 to-emerald-500/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
          <CardHeader class="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle class="text-sm font-medium text-muted-foreground">Today's Revenue</CardTitle>
            <div class="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 transition-transform duration-200 group-hover:scale-110 dark:text-emerald-400">
              <CircleDollarSign class="size-5" />
            </div>
          </CardHeader>
          <CardContent class="space-y-1">
            <div class="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              ${{ summary.todayRevenueUsd.toFixed(2) }}
            </div>
            <p class="text-xs font-medium text-muted-foreground tabular-nums">
              {{ formatKhr(summary.todayRevenueKhr) }} KHR
            </p>
          </CardContent>
        </Card>

        <!-- Card 2: Today's Orders -->
        <Card class="stat-card group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div class="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-blue-500/0 via-blue-500/60 to-blue-500/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
          <CardHeader class="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle class="text-sm font-medium text-muted-foreground">Today's Orders</CardTitle>
            <div class="flex size-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 transition-transform duration-200 group-hover:scale-110 dark:text-blue-400">
              <Receipt class="size-5" />
            </div>
          </CardHeader>
          <CardContent class="space-y-1">
            <div class="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {{ summary.todayInvoiceCount }}
            </div>
            <p class="text-xs font-medium text-muted-foreground">
              {{ summary.todayInvoiceCount === 1 ? '1 completed invoice' : `${summary.todayInvoiceCount} completed invoices` }}
            </p>
          </CardContent>
        </Card>

        <!-- Card 3: Total Menu Items -->
        <Card class="stat-card group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div class="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-amber-500/0 via-amber-500/60 to-amber-500/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
          <CardHeader class="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle class="text-sm font-medium text-muted-foreground">Menu Items</CardTitle>
            <div class="flex size-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 transition-transform duration-200 group-hover:scale-110 dark:text-amber-400">
              <Utensils class="size-5" />
            </div>
          </CardHeader>
          <CardContent class="space-y-1">
            <div class="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {{ summary.totalMenuItems }}
            </div>
            <p class="text-xs font-medium text-muted-foreground">
              Across {{ summary.totalCategories }} {{ summary.totalCategories === 1 ? 'category' : 'categories' }}
            </p>
          </CardContent>
        </Card>

        <!-- Card 4: Categories -->
        <Card class="stat-card group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div class="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-purple-500/0 via-purple-500/60 to-purple-500/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
          <CardHeader class="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle class="text-sm font-medium text-muted-foreground">Categories</CardTitle>
            <div class="flex size-9 items-center justify-center rounded-lg bg-purple-500/10 text-purple-600 transition-transform duration-200 group-hover:scale-110 dark:text-purple-400">
              <Layers class="size-5" />
            </div>
          </CardHeader>
          <CardContent class="space-y-1">
            <div class="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {{ summary.totalCategories }}
            </div>
            <p class="text-xs font-medium text-muted-foreground">
              Organized sections
            </p>
          </CardContent>
        </Card>
      </div>

      <!-- Main Row: 7-Day Revenue Trend Chart & Top Selling Items -->
      <div class="grid gap-6 lg:grid-cols-7">
        <!-- 7-Day Revenue Trend Chart -->
        <Card class="flex flex-col justify-between lg:col-span-4">
          <CardHeader class="flex flex-row items-center justify-between gap-4 pb-4">
            <div>
              <CardTitle>Revenue Trend</CardTitle>
              <CardDescription>Daily sales performance for the last 7 days</CardDescription>
            </div>
            <!-- Currency Toggle -->
            <div
              class="flex items-center rounded-lg border bg-muted p-0.5 text-xs font-medium"
              role="tablist"
              aria-label="Chart currency"
            >
              <button
                type="button"
                role="tab"
                :aria-selected="chartCurrency === 'USD'"
                class="rounded px-2.5 py-1 transition-all"
                :class="chartCurrency === 'USD' ? 'bg-background text-foreground shadow-xs font-semibold' : 'text-muted-foreground hover:text-foreground'"
                @click="chartCurrency = 'USD'"
              >
                USD ($)
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="chartCurrency === 'KHR'"
                class="rounded px-2.5 py-1 transition-all"
                :class="chartCurrency === 'KHR' ? 'bg-background text-foreground shadow-xs font-semibold' : 'text-muted-foreground hover:text-foreground'"
                @click="chartCurrency = 'KHR'"
              >
                KHR (៛)
              </button>
            </div>
          </CardHeader>

          <CardContent class="flex-1 pb-4">
            <!-- Chart Container -->
            <div v-if="hasChartSales" class="relative flex h-64 flex-col justify-end pt-6">
              <!-- Y-Axis guideline values -->
              <div class="pointer-events-none absolute inset-x-0 inset-y-0 flex flex-col justify-between text-[11px] text-muted-foreground/60 tabular-nums">
                <div class="flex items-center justify-between border-b border-border/40 pb-0.5">
                  <span>{{ formatChartValue(maxChartValue) }}</span>
                </div>
                <div class="flex items-center justify-between border-b border-border/40 pb-0.5">
                  <span>{{ formatChartValue(maxChartValue * 0.66) }}</span>
                </div>
                <div class="flex items-center justify-between border-b border-border/40 pb-0.5">
                  <span>{{ formatChartValue(maxChartValue * 0.33) }}</span>
                </div>
                <div class="flex items-center justify-between border-b border-border/60 pb-0.5">
                  <span>0</span>
                </div>
              </div>

              <!-- Bar Columns -->
              <div class="relative z-10 grid h-52 grid-cols-7 items-end gap-2 px-2 sm:gap-4">
                <div
                  v-for="(day, idx) in summary.last7DaysRevenue"
                  :key="day.date"
                  class="group relative flex h-full flex-col items-center justify-end"
                >
                  <!-- Tooltip -->
                  <div
                    class="pointer-events-none absolute -top-12 z-30 hidden whitespace-nowrap rounded-md bg-foreground px-2.5 py-1 text-xs text-background shadow-md transition-opacity group-hover:block"
                  >
                    <div class="font-medium">{{ day.label }} ({{ day.date }})</div>
                    <div class="text-[11px] opacity-90 tabular-nums">
                      ${{ day.totalUsd.toFixed(2) }} · {{ formatKhr(day.totalKhr) }} KHR
                    </div>
                  </div>

                  <!-- Bar -->
                  <div
                    class="chart-bar w-full max-w-[42px] rounded-t-md transition-all duration-300 group-hover:opacity-90"
                    :class="idx === 6
                      ? 'bg-gradient-to-t from-primary/80 to-primary shadow-xs'
                      : 'bg-gradient-to-t from-primary/40 to-primary/75'"
                    :style="{
                      height: `${getBarHeightPercentage(day)}%`,
                      minHeight: (chartCurrency === 'USD' ? day.totalUsd : day.totalKhr) > 0 ? '6px' : '0px',
                      animationDelay: `${idx * 60}ms`,
                    }"
                  />

                  <!-- X-Axis Label -->
                  <span
                    class="mt-2 text-center text-xs transition-colors"
                    :class="idx === 6 ? 'font-semibold text-foreground' : 'text-muted-foreground group-hover:text-foreground'"
                  >
                    {{ day.label }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Empty Chart State -->
            <div
              v-else
              class="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border/60 p-6 text-center"
            >
              <div class="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <TrendingUp class="size-5" />
              </div>
              <p class="text-sm font-medium text-foreground">No sales recorded yet this week</p>
              <p class="max-w-xs text-xs text-muted-foreground">
                Once orders are created via the POS or public menu, your daily sales trend will appear here.
              </p>
              <Button as-child variant="outline" size="sm" class="mt-2">
                <RouterLink to="/invoice">Open POS</RouterLink>
              </Button>
            </div>
          </CardContent>
        </Card>

        <!-- Top Selling Items -->
        <Card class="flex flex-col justify-between lg:col-span-3">
          <CardHeader class="pb-3">
            <div class="flex items-center justify-between">
              <div>
                <CardTitle>Top Selling Dishes</CardTitle>
                <CardDescription>Most popular items in the last 30 days</CardDescription>
              </div>
              <div class="flex size-8 items-center justify-center rounded-lg bg-amber-500/10">
                <Flame class="size-4 text-amber-500" />
              </div>
            </div>
          </CardHeader>

          <CardContent class="flex-1">
            <div v-if="summary.topItems.length" class="flex flex-col divide-y divide-border/50">
              <div
                v-for="(item, index) in summary.topItems"
                :key="item.id"
                class="group flex items-center justify-between rounded-md py-2.5 pr-2 transition-colors first:pt-0 last:pb-0 hover:bg-muted/40"
              >
                <div class="flex items-center gap-3 overflow-hidden pr-2">
                  <!-- Rank indicator -->
                  <span
                    class="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums"
                    :class="index === 0
                      ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                      : index === 1
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground'"
                  >
                    #{{ index + 1 }}
                  </span>

                  <!-- Thumbnail or Fallback Icon -->
                  <div class="relative size-9 shrink-0 overflow-hidden rounded-md border bg-muted">
                    <img
                      v-if="item.imageUrl"
                      :src="item.imageUrl"
                      :alt="item.name"
                      loading="lazy"
                      class="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    <div v-else class="flex size-full items-center justify-center text-muted-foreground">
                      <Utensils class="size-4" />
                    </div>
                  </div>

                  <!-- Details -->
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-foreground">{{ item.name }}</p>
                    <p class="text-xs text-muted-foreground">{{ item.categoryName }}</p>
                  </div>
                </div>

                <!-- Quantity and Revenue -->
                <div class="shrink-0 text-right">
                  <Badge variant="secondary" class="text-xs font-medium tabular-nums">
                    {{ item.quantitySold }} sold
                  </Badge>
                  <p class="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    ${{ item.totalRevenueUsd.toFixed(2) }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Empty Top Items State -->
            <div
              v-else
              class="flex h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border/60 p-6 text-center"
            >
              <div class="flex size-10 items-center justify-center rounded-full bg-muted">
                <Utensils class="size-5 text-muted-foreground" />
              </div>
              <p class="text-sm font-medium text-foreground">No dishes sold yet</p>
              <p class="text-xs text-muted-foreground">
                Items ordered in the POS will rank here by total quantity sold.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Recent Invoices Table -->
      <Card>
        <CardHeader class="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>Latest completed invoices from your POS</CardDescription>
          </div>
          <Button as-child variant="ghost" size="sm" class="gap-1 text-xs">
            <RouterLink to="/invoice">
              <span>View POS</span>
              <ArrowUpRight class="size-3.5" />
            </RouterLink>
          </Button>
        </CardHeader>

        <CardContent>
          <div v-if="summary.recentInvoices.length" class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-border/60 text-xs text-muted-foreground">
                <tr>
                  <th class="pb-3 font-medium">Invoice #</th>
                  <th class="pb-3 font-medium">Date & Time</th>
                  <th class="pb-3 font-medium">Payment</th>
                  <th class="pb-3 font-medium">Table / Server</th>
                  <th class="pb-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/40">
                <tr
                  v-for="invoice in summary.recentInvoices"
                  :key="invoice.id"
                  class="group transition-colors hover:bg-muted/40"
                >
                  <td class="py-3">
                    <span class="inline-block rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground">
                      {{ invoice.invoiceNumber }}
                    </span>
                  </td>
                  <td class="py-3 text-xs text-muted-foreground tabular-nums">
                    {{ invoice.date || formatDate(invoice.createdAt) }}
                  </td>
                  <td class="py-3">
                    <Badge
                      variant="outline"
                      class="text-[11px] font-medium uppercase tracking-wider"
                      :class="getPaymentMethodClass(invoice.paymentMethod)"
                    >
                      {{ invoice.paymentMethod }}
                    </Badge>
                  </td>
                  <td class="py-3 text-xs text-muted-foreground">
                    <span v-if="invoice.tableNumber">Table {{ invoice.tableNumber }}</span>
                    <span v-if="invoice.tableNumber && invoice.serverName"> · </span>
                    <span v-if="invoice.serverName">{{ invoice.serverName }}</span>
                    <span v-if="!invoice.tableNumber && !invoice.serverName">-</span>
                  </td>
                  <td class="py-3 text-right tabular-nums">
                    <div class="font-medium text-foreground">
                      ${{ invoice.totalUsd.toFixed(2) }}
                    </div>
                    <div class="text-[11px] text-muted-foreground">
                      {{ formatKhr(invoice.totalKhr) }} KHR
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Empty Recent Invoices -->
          <div
            v-else
            class="flex flex-col items-center justify-center gap-2 py-10 text-center"
          >
            <div class="flex size-12 items-center justify-center rounded-full bg-muted">
              <Receipt class="size-6 text-muted-foreground" />
            </div>
            <p class="text-sm font-medium text-foreground">No orders generated yet</p>
            <p class="max-w-xs text-xs text-muted-foreground">
              When you checkout orders using the POS builder, receipts and invoices will be logged here.
            </p>
            <Button as-child size="sm" class="mt-2">
              <RouterLink to="/invoice">Go to POS</RouterLink>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CircleDollarSign,
  Receipt,
  Utensils,
  Layers,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  Flame,
  ArrowUpRight,
  Sparkles,
  Plus,
} from '@lucide/vue'
import { fetchDashboardSummary } from '@/api/dashboard'
import type { DashboardSummary, DayRevenue } from '@/types/dashboard'

const isLoading = ref(true)
const error = ref('')
const summary = ref<DashboardSummary | null>(null)
const chartCurrency = ref<'USD' | 'KHR'>('USD')

const formatKhr = (val: number) => (val || 0).toLocaleString('en-US')

function formatDate(isoString: string) {
  if (!isoString) return ''
  const d = new Date(isoString)
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function getPaymentMethodClass(method: string) {
  switch (method?.toLowerCase()) {
    case 'khqr':
      return 'border-blue-500/30 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
    case 'cash':
      return 'border-emerald-500/30 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
    case 'card':
      return 'border-purple-500/30 bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
    default:
      return 'border-muted text-muted-foreground'
  }
}

// --- Chart calculations ---
const hasChartSales = computed(() => {
  if (!summary.value?.last7DaysRevenue) return false
  return summary.value.last7DaysRevenue.some((day) => day.totalUsd > 0 || day.totalKhr > 0)
})

const maxChartValue = computed(() => {
  if (!summary.value?.last7DaysRevenue) return 1
  const values = summary.value.last7DaysRevenue.map((d) =>
    chartCurrency.value === 'USD' ? d.totalUsd : d.totalKhr,
  )
  const max = Math.max(...values, 0)
  return max > 0 ? max : (chartCurrency.value === 'USD' ? 10 : 40000)
})

function formatChartValue(val: number) {
  if (chartCurrency.value === 'USD') {
    return `$${Math.round(val)}`
  }
  if (val >= 1000000) {
    return `${(val / 1000000).toFixed(1)}M`
  }
  if (val >= 1000) {
    return `${Math.round(val / 1000)}k`
  }
  return formatKhr(Math.round(val))
}

function getBarHeightPercentage(day: DayRevenue) {
  const val = chartCurrency.value === 'USD' ? day.totalUsd : day.totalKhr
  const max = maxChartValue.value
  if (max <= 0) return 0
  const pct = (val / max) * 100
  return Math.min(Math.max(pct, 0), 100)
}

async function loadDashboard() {
  isLoading.value = true
  error.value = ''
  try {
    summary.value = await fetchDashboardSummary()
  } catch (err: any) {
    console.error('Failed to load dashboard summary:', err)
    error.value = err?.response?.data?.message || 'Failed to load dashboard data. Please try again.'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadDashboard()
})
</script>

<style scoped>
/* Staggered entrance for loaded content */
.dashboard-enter {
  animation: fade-up 0.35s ease both;
}

/* Stat card entrance (applied to direct children of the grid) */
.grid > .stat-card {
  animation: fade-up 0.4s ease both;
}
.grid > .stat-card:nth-child(2) {
  animation-delay: 60ms;
}
.grid > .stat-card:nth-child(3) {
  animation-delay: 120ms;
}
.grid > .stat-card:nth-child(4) {
  animation-delay: 180ms;
}

/* Bar grow-in on load (height is set inline; scale from bottom) */
.chart-bar {
  transform-origin: bottom;
  animation: bar-grow 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes fade-up {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes bar-grow {
  from {
    transform: scaleY(0);
  }
  to {
    transform: scaleY(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dashboard-enter,
  .grid > .stat-card,
  .chart-bar {
    animation: none;
  }
}
</style>