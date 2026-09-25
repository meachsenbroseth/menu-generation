<!-- views/dashboard.vue -->
<template>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
    <!-- Header -->
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">{{ $t('dashboard.title') }}</h1>
        <p class="text-sm text-muted-foreground">
          {{ $t('dashboard.subtitle') }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          class="h-9 gap-1.5"
          :disabled="isLoading"
          :aria-label="$t('dashboard.refresh')"
          @click="loadDashboard"
        >
          <RefreshCw class="size-3.5" :class="{ 'animate-spin': isLoading }" />
          <span>{{ $t('common.refresh') }}</span>
        </Button>
        <Button as-child size="sm" class="h-9 gap-1.5 shadow-xs">
          <RouterLink to="/invoice">
            <Receipt class="size-3.5" />
            <span>{{ $t('dashboard.openPos') }}</span>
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
        {{ $t('common.retry') }}
      </Button>
    </div>

    <!-- Loading Skeleton State -->
    <div v-if="isLoading" class="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
      <!-- 4 Stat Cards Skeletons -->
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard v-for="i in 4" :key="i" title="" loading />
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
              <h2 class="text-base font-semibold text-foreground">{{ $t('dashboard.welcomeTitle') }}</h2>
            </div>
            <p class="text-sm text-muted-foreground">
              {{ $t('dashboard.welcomeDesc') }}
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <Button as-child size="sm">
              <RouterLink to="/menu">
                <Plus class="mr-1.5 size-4" />
                {{ $t('dashboard.addMenuItems') }}
              </RouterLink>
            </Button>
            <Button as-child variant="outline" size="sm">
              <RouterLink to="/settings">{{ $t('nav.settings') }}</RouterLink>
            </Button>
          </div>
        </CardContent>
      </Card>

      <!-- Stat Cards Row -->
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <!-- Card 1: Today's Revenue -->
        <StatCard
          :title="$t('dashboard.revenueToday')"
          :value="`$${summary.todayRevenueUsd.toFixed(2)}`"
          :subtitle="`${formatKhr(summary.todayRevenueKhr)} KHR`"
          :icon="CircleDollarSign"
          icon-color="emerald"
          accent-hover
        />

        <!-- Card 2: Today's Orders -->
        <StatCard
          :title="$t('dashboard.invoicesToday')"
          :value="summary.todayInvoiceCount"
          :subtitle="summary.todayInvoiceCount === 1 ? `1 ${$t('dashboard.status')}` : `${summary.todayInvoiceCount} ${$t('dashboard.invoicesToday')}`"
          :icon="Receipt"
          icon-color="blue"
          accent-hover
        />

        <!-- Card 3: Total Menu Items -->
        <StatCard
          :title="$t('dashboard.menuItems')"
          :value="summary.totalMenuItems"
          :subtitle="`${summary.totalCategories} ${$t('menu.categories')}`"
          :icon="Utensils"
          icon-color="amber"
          accent-hover
        />

        <!-- Card 4: Categories -->
        <StatCard
          :title="$t('menu.categories')"
          :value="summary.totalCategories"
          :subtitle="$t('dashboard.activeItems')"
          :icon="Layers"
          icon-color="purple"
          accent-hover
        />
      </div>

      <!-- Main Row: 7-Day Revenue Trend Chart & Top Selling Items -->
      <div class="grid gap-6 lg:grid-cols-7">
        <!-- 7-Day Revenue Trend Chart -->
        <Card class="flex flex-col justify-between lg:col-span-4">
          <CardHeader class="flex flex-row items-center justify-between gap-4 pb-4">
            <div>
              <CardTitle>{{ $t('dashboard.salesTrend') }}</CardTitle>
              <CardDescription>{{ $t('dashboard.salesTrendSubtitle') }}</CardDescription>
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
              <p class="text-sm font-medium text-foreground">{{ $t('dashboard.noSalesToday') }}</p>
              <p class="max-w-xs text-xs text-muted-foreground">
                {{ $t('dashboard.salesTrendSubtitle') }}
              </p>
              <Button as-child variant="outline" size="sm" class="mt-2">
                <RouterLink to="/invoice">{{ $t('dashboard.openPos') }}</RouterLink>
              </Button>
            </div>
          </CardContent>
        </Card>

        <!-- Top Selling Items -->
        <Card class="flex flex-col justify-between lg:col-span-3">
          <CardHeader class="pb-3">
            <div class="flex items-center justify-between">
              <div>
                <CardTitle>{{ $t('dashboard.topSelling') }}</CardTitle>
                <CardDescription>{{ $t('dashboard.topSellingSubtitle') }}</CardDescription>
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
                v-memo="[item.id, item.quantitySold, item.totalRevenueUsd, locale]"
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
                    {{ item.quantitySold }}
                  </Badge>
                  <p class="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    ${{ item.totalRevenueUsd.toFixed(2) }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Empty Top Items State -->
            <EmptyState
              v-else
              :title="$t('dashboard.noTopItems')"
              :description="$t('dashboard.topSellingSubtitle')"
              :icon="Utensils"
              class="h-48 border border-dashed border-border/60 rounded-lg p-6 py-6"
            />
          </CardContent>
        </Card>
      </div>

      <!-- Recent Invoices Table -->
      <Card>
        <CardHeader class="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{{ $t('dashboard.recentInvoices') }}</CardTitle>
            <CardDescription>{{ $t('dashboard.recentInvoicesSubtitle') }}</CardDescription>
          </div>
          <Button as-child variant="ghost" size="sm" class="gap-1 text-xs">
            <RouterLink to="/invoice">
              <span>{{ $t('dashboard.viewAll') }}</span>
              <ArrowUpRight class="size-3.5" />
            </RouterLink>
          </Button>
        </CardHeader>

        <CardContent>
          <div v-if="summary.recentInvoices.length" class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-border/60 text-xs text-muted-foreground">
                <tr>
                  <th class="pb-3 font-medium">{{ $t('dashboard.invoiceNo') }}</th>
                  <th class="pb-3 font-medium">{{ $t('dashboard.date') }}</th>
                  <th class="pb-3 font-medium">{{ $t('dashboard.paymentMethod') }}</th>
                  <th class="pb-3 font-medium">{{ $t('dashboard.table') }}</th>
                  <th class="pb-3 text-right font-medium">{{ $t('dashboard.total') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/40">
                <tr
                  v-for="invoice in summary.recentInvoices"
                  :key="invoice.id"
                  v-memo="[invoice.id, invoice.status, invoice.paymentMethod, invoice.totalUsd, invoice.totalKhr, locale]"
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
                    <StatusBadge
                      :status="invoice.paymentMethod"
                      :label="invoice.paymentMethod"
                      :dot="false"
                      class="text-[11px] uppercase tracking-wider"
                    />
                  </td>
                  <td class="py-3 text-xs text-muted-foreground">
                    <span v-if="invoice.tableNumber">{{ $t('dashboard.tableNumber', { table: invoice.tableNumber }) }}</span>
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
          <EmptyState
            v-else
            :title="$t('dashboard.noRecentInvoices')"
            :description="$t('dashboard.startFirstInvoice')"
            :icon="Receipt"
            class="py-10"
          >
            <template #action>
              <Button as-child size="sm" class="mt-2">
                <RouterLink to="/invoice">{{ $t('dashboard.openPos') }}</RouterLink>
              </Button>
            </template>
          </EmptyState>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { StatCard, StatusBadge, EmptyState } from '@/components/shared'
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

const { t, locale } = useI18n()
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
    error.value = err?.response?.data?.message || t('common.somethingWentWrong')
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