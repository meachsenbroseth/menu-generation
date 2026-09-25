<template>
  <div class="flex flex-col gap-6 pb-12">
    <!-- Page Header -->
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {{ $t('billing.title') }}
          </h1>
          <Badge variant="outline" class="border-primary/40 bg-primary/10 text-xs font-semibold text-primary">
            {{ $t('plans.title') }}
          </Badge>
        </div>
        <p class="text-sm text-muted-foreground mt-1">
          {{ $t('billing.subtitle') }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          class="h-9 gap-1.5 text-xs"
          :disabled="isLoading"
          @click="loadBillingData"
        >
          <RefreshCw class="size-3.5" :class="{ 'animate-spin': isLoading }" />
          <span>{{ $t('common.refresh') }}</span>
        </Button>
      </div>
    </div>

    <!-- Pending / Awaiting Payment Alert Banner -->
    <div
      v-if="pendingRequest"
      class="rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
      :class="pendingRequest.status === 'AWAITING_PAYMENT' ? 'border-blue-500/30 bg-blue-500/10 text-blue-950 dark:text-blue-100' : 'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-100'"
    >
      <div class="flex items-start gap-3">
        <div
          class="flex size-9 shrink-0 items-center justify-center rounded-lg"
          :class="pendingRequest.status === 'AWAITING_PAYMENT' ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400' : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'"
        >
          <QrCode v-if="pendingRequest.status === 'AWAITING_PAYMENT'" class="size-5" />
          <Clock v-else class="size-5" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h3 class="font-semibold text-sm sm:text-base">
              {{ pendingRequest.status === 'AWAITING_PAYMENT' ? $t('billing.pendingBannerAwaitingPayment', { plan: pendingRequest.requestedPlanName }) : $t('billing.pendingBannerManualReview', { plan: pendingRequest.requestedPlanName }) }}
            </h3>
            <Badge
              variant="secondary"
              class="text-[10px] font-semibold uppercase"
              :class="pendingRequest.status === 'AWAITING_PAYMENT' ? 'bg-blue-500/20 text-blue-700 dark:text-blue-300' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'"
            >
              {{ pendingRequest.status === 'AWAITING_PAYMENT' ? $t('common.pending') : $t('common.pending') }}
            </Badge>
          </div>
          <p class="text-xs sm:text-sm mt-1" :class="pendingRequest.status === 'AWAITING_PAYMENT' ? 'text-blue-900/80 dark:text-blue-200/80' : 'text-amber-900/80 dark:text-amber-200/80'">
            <template v-if="pendingRequest.status === 'AWAITING_PAYMENT'">
              ABA PayWay KHQR — {{ formatDate(pendingRequest.createdAt) }}
            </template>
            <template v-else>
              {{ formatDate(pendingRequest.createdAt) }}
            </template>
          </p>
          <p v-if="pendingRequest.note" class="text-xs text-muted-foreground mt-1 italic">
            Note: "{{ pendingRequest.note }}"
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
        <Button
          v-if="pendingRequest.status === 'AWAITING_PAYMENT'"
          size="sm"
          class="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5"
          @click="resumeAwaitingPayment"
        >
          <QrCode class="size-3.5" />
          <span>{{ $t('billing.completePayment') }}</span>
        </Button>
        <ConfirmDialog
          :title="pendingRequest.status === 'AWAITING_PAYMENT' ? $t('billing.cancelPayment') : $t('billing.cancelRequest')"
          :description="pendingRequest.status === 'AWAITING_PAYMENT' ? 'Are you sure you want to cancel your pending payment? This will terminate the checkout session.' : 'Are you sure you want to cancel your upgrade request?'"
          variant="destructive"
          :loading="isCancelling"
          @confirm="handleCancelRequest"
        >
          <template #trigger>
            <Button
              variant="outline"
              size="sm"
              class="h-8 text-xs hover:bg-destructive/10 hover:text-destructive border-border/70"
              :disabled="isCancelling"
            >
              <XCircle class="mr-1.5 size-3.5" />
              <span>{{ pendingRequest.status === 'AWAITING_PAYMENT' ? $t('billing.cancelPayment') : $t('billing.cancelRequest') }}</span>
            </Button>
          </template>
        </ConfirmDialog>
      </div>
    </div>

    <!-- ─── Current Usage & Limits Card ───────────────────────────────────── -->
    <Card class="border-border/70 shadow-xs">
      <CardHeader class="pb-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle class="text-base font-semibold flex items-center gap-2">
              <span>{{ $t('billing.currentPlan') }}:</span>
              <span class="text-primary font-bold text-lg">{{ currentPlanName }}</span>
              <Badge variant="secondary" class="text-xs font-normal">
                ${{ currentPlanPrice }} {{ $t('plans.perMonth') }}
              </Badge>
            </CardTitle>
            <CardDescription class="text-xs mt-0.5">
              {{ $t('billing.liveCapacity') }}
            </CardDescription>
          </div>

          <div v-if="isAtAnyLimit" class="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20">
            <AlertCircle class="size-4 shrink-0" />
            <span>{{ $t('billing.limitReachedBanner') }}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent class="grid gap-6 sm:grid-cols-2 pt-2">
        <!-- Menu Items Usage Meter -->
        <div class="space-y-2 rounded-lg border border-border/50 bg-muted/20 p-4">
          <div class="flex items-center justify-between text-xs">
            <span class="font-medium text-foreground flex items-center gap-1.5">
              <UtensilsCrossed class="size-4 text-primary" />
              {{ $t('billing.menuItemsUsage') }}
            </span>
            <span class="font-semibold text-muted-foreground">
              <span class="text-foreground">{{ usage.menuItemCount }}</span>
              /
              <span>{{ usage.maxMenuItems === -1 ? $t('common.unlimited') : usage.maxMenuItems }}</span>
            </span>
          </div>

          <!-- Progress bar -->
          <div class="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              class="h-full transition-all duration-500"
              :class="menuItemProgressColor"
              :style="{ width: `${menuItemProgressPercent}%` }"
            />
          </div>

          <p class="text-[11px] text-muted-foreground">
            <template v-if="usage.maxMenuItems === -1">
              {{ $t('billing.unlimitedMenuItemsPermitted') }}
            </template>
            <template v-else-if="usage.menuItemCount >= usage.maxMenuItems">
              <span class="text-destructive font-medium">{{ $t('billing.capacityFullBlocked') }}</span>
            </template>
            <template v-else>
              {{ $t('billing.slotsRemaining', { count: usage.maxMenuItems - usage.menuItemCount }) }}
            </template>
          </p>
        </div>

        <!-- Banner Slides Usage Meter -->
        <div class="space-y-2 rounded-lg border border-border/50 bg-muted/20 p-4">
          <div class="flex items-center justify-between text-xs">
            <span class="font-medium text-foreground flex items-center gap-1.5">
              <Image class="size-4 text-primary" />
              {{ $t('billing.bannerSlidesUsage') }}
            </span>
            <span class="font-semibold text-muted-foreground">
              <span class="text-foreground">{{ usage.bannerSlideCount }}</span>
              /
              <span>{{ usage.maxBannerSlides === -1 ? $t('common.unlimited') : usage.maxBannerSlides }}</span>
            </span>
          </div>

          <!-- Progress bar -->
          <div class="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              class="h-full transition-all duration-500"
              :class="bannerSlideProgressColor"
              :style="{ width: `${bannerSlideProgressPercent}%` }"
            />
          </div>

          <p class="text-[11px] text-muted-foreground">
            <template v-if="usage.maxBannerSlides === -1">
              {{ $t('billing.unlimitedSlidesPermitted') }}
            </template>
            <template v-else-if="usage.bannerSlideCount >= usage.maxBannerSlides">
              <span class="text-destructive font-medium">{{ $t('billing.bannerLimitReachedNotice') }}</span>
            </template>
            <template v-else>
              {{ $t('billing.bannerSlotsRemaining', { count: usage.maxBannerSlides - usage.bannerSlideCount }) }}
            </template>
          </p>
        </div>
      </CardContent>
    </Card>

    <!-- ─── Plan Comparison Section ───────────────────────────────────────── -->
    <div class="space-y-4">
      <div class="flex flex-col gap-1">
        <h2 class="text-xl font-bold tracking-tight text-foreground">
          {{ $t('plans.availableTiers') }}
        </h2>
        <p class="text-xs sm:text-sm text-muted-foreground">
          {{ $t('plans.comparePlansDesc') }}
        </p>
      </div>

      <!-- Plans Loading Skeleton -->
      <div v-if="isLoading" class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card v-for="i in 2" :key="i" class="border-border/60 p-6 space-y-4">
          <Skeleton class="h-6 w-24" />
          <Skeleton class="h-4 w-48" />
          <Skeleton class="h-10 w-32" />
          <div class="space-y-2 pt-4">
            <Skeleton v-for="j in 4" :key="j" class="h-4 w-full" />
          </div>
          <Skeleton class="h-10 w-full mt-4" />
        </Card>
      </div>

      <!-- Plan Cards Grid -->
      <div v-else class="grid gap-6 md:grid-cols-2 lg:grid-cols-3 items-stretch">
        <Card
          v-for="plan in sortedPlans"
          :key="plan.id"
          v-memo="[
            plan.id,
            plan.price,
            isCurrentPlan(plan),
            isLowerPlan(plan),
            pendingRequest?.requestedPlanId,
            pendingRequest?.status,
            locale
          ]"
          class="flex flex-col justify-between transition-all duration-200 border-2"
          :class="getPlanCardClasses(plan)"
        >
          <!-- Card Top Content -->
          <div>
            <CardHeader class="pb-3">
              <div class="flex items-center justify-between">
                <CardTitle class="text-lg font-bold tracking-tight text-foreground">
                  {{ plan.name }}
                </CardTitle>

                <!-- Plan status tags -->
                <Badge
                  v-if="isCurrentPlan(plan)"
                  class="bg-primary text-primary-foreground text-xs font-semibold px-2 py-0.5"
                >
                  {{ $t('plans.currentPlanBadge') }}
                </Badge>
                <Badge
                  v-else-if="pendingRequest && pendingRequest.requestedPlanId === plan.id && pendingRequest.status === 'AWAITING_PAYMENT'"
                  variant="secondary"
                  class="bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30 text-xs font-medium"
                >
                  {{ $t('billing.checkoutBadge') }}
                </Badge>
                <Badge
                  v-else-if="pendingRequest && pendingRequest.requestedPlanId === plan.id"
                  variant="secondary"
                  class="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs font-medium"
                >
                  {{ $t('common.pending') }}
                </Badge>
                <Badge
                  v-else-if="plan.price > 0"
                  variant="outline"
                  class="border-primary/40 bg-primary/5 text-primary text-[11px]"
                >
                  {{ $t('common.popular') }}
                </Badge>
                <Badge
                  v-else
                  variant="secondary"
                  class="text-[11px] font-normal"
                >
                  {{ $t('common.freeTier') }}
                </Badge>
              </div>

              <p class="text-xs text-muted-foreground mt-1.5 min-h-[32px] line-clamp-2">
                {{ plan.description || 'Flexible platform tools designed for modern dining establishments.' }}
              </p>
            </CardHeader>

            <!-- Pricing Block -->
            <div class="px-6 pb-4 border-b border-border/40">
              <div class="flex items-baseline gap-1">
                <span class="text-3xl font-extrabold tracking-tight text-foreground">
                  ${{ plan.price }}
                </span>
                <span class="text-xs text-muted-foreground font-medium">
                  / {{ plan.billingInterval || 'month' }}
                </span>
              </div>
              <p class="text-[11px] text-muted-foreground mt-0.5">
                {{ plan.price === 0 ? $t('plans.foreverFree') : $t('plans.billedMonthly') }}
              </p>
            </div>

            <!-- Features Checklist -->
            <CardContent class="pt-5 pb-6">
              <div class="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                {{ $t('plans.planEntitlements') }}
              </div>
              <ul class="space-y-2.5 text-xs text-foreground">
                <!-- Menu Items Limit -->
                <li class="flex items-center gap-2.5">
                  <div class="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Check class="size-3" />
                  </div>
                  <span>
                    <strong class="font-semibold text-foreground">
                      {{ plan.maxMenuItems === -1 ? $t('common.unlimited') : plan.maxMenuItems }}
                    </strong>
                    {{ $t('plans.menuItemsFeature') }}
                  </span>
                </li>

                <!-- Banner Slides Limit -->
                <li class="flex items-center gap-2.5">
                  <div class="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Check class="size-3" />
                  </div>
                  <span>
                    <strong class="font-semibold text-foreground">
                      {{ plan.maxBannerSlides === -1 ? $t('common.unlimited') : plan.maxBannerSlides }}
                    </strong>
                    {{ $t('plans.bannerSlidesFeature') }}
                  </span>
                </li>

                <!-- Public Customer Menu -->
                <li class="flex items-center gap-2.5">
                  <div class="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Check class="size-3" />
                  </div>
                  <span>{{ $t('plans.publicQrMenuFeature') }} (<code class="text-[11px] bg-muted px-1 rounded">/m/:slug</code>)</span>
                </li>

                <!-- Dual Currency -->
                <li class="flex items-center gap-2.5">
                  <div class="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Check class="size-3" />
                  </div>
                  <span>{{ $t('plans.dualCurrencyFeature') }}</span>
                </li>

                <!-- POS Invoicing & Receipt -->
                <li
                  class="flex items-center gap-2.5"
                  :class="plan.hasInvoicing ? 'text-foreground' : 'text-muted-foreground/60 line-through'"
                >
                  <div
                    class="flex size-4 shrink-0 items-center justify-center rounded-full"
                    :class="plan.hasInvoicing ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground/40'"
                  >
                    <Check class="size-3" />
                  </div>
                  <span>{{ $t('plans.posInvoicingFeature') }}</span>
                </li>

                <!-- QR Table Features (Grow Tier) -->
                <li
                  class="flex items-center gap-2.5"
                  :class="plan.price > 0 ? 'text-foreground' : 'text-muted-foreground/60 line-through'"
                >
                  <div
                    class="flex size-4 shrink-0 items-center justify-center rounded-full"
                    :class="plan.price > 0 ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground/40'"
                  >
                    <Check class="size-3" />
                  </div>
                  <span>{{ $t('plans.batchQrFeature') }}</span>
                </li>

                <!-- Priority Support -->
                <li
                  class="flex items-center gap-2.5"
                  :class="plan.price > 0 ? 'text-foreground' : 'text-muted-foreground/60 line-through'"
                >
                  <div
                    class="flex size-4 shrink-0 items-center justify-center rounded-full"
                    :class="plan.price > 0 ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground/40'"
                  >
                    <Check class="size-3" />
                  </div>
                  <span>{{ $t('plans.prioritySupportFeature') }}</span>
                </li>
              </ul>
            </CardContent>
          </div>

          <!-- Card Bottom CTA Action -->
          <CardFooter class="pt-0 pb-6 px-6">
            <!-- 1. Current Plan State -->
            <Button
              v-if="isCurrentPlan(plan)"
              variant="outline"
              disabled
              class="w-full h-10 gap-1.5 text-xs font-semibold bg-muted/30 border-primary/30 text-primary"
            >
              <BadgeCheck class="size-4 text-primary" />
              <span>{{ $t('plans.currentPlanBadge') }}</span>
            </Button>

            <!-- 2. Awaiting Payment for this plan -->
            <Button
              v-else-if="pendingRequest && pendingRequest.requestedPlanId === plan.id && pendingRequest.status === 'AWAITING_PAYMENT'"
              variant="default"
              class="w-full h-10 gap-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
              @click="resumeAwaitingPayment"
            >
              <QrCode class="size-4" />
              <span>{{ $t('billing.completePayment') }}</span>
            </Button>

            <!-- 3. Pending Request for This Plan -->
            <Button
              v-else-if="pendingRequest && pendingRequest.requestedPlanId === plan.id"
              variant="outline"
              disabled
              class="w-full h-10 gap-1.5 text-xs font-semibold border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            >
              <Clock class="size-4 animate-pulse" />
              <span>{{ $t('common.pending') }}</span>
            </Button>

            <!-- 4. Lower Plan Tier (Hidden/Disabled) -->
            <Button
              v-else-if="isLowerPlan(plan)"
              variant="ghost"
              disabled
              class="w-full h-10 text-xs text-muted-foreground/60 border border-dashed border-border/60 cursor-not-allowed"
            >
              <span>{{ $t('plans.downgradeNotSupported') }}</span>
            </Button>

            <!-- 5. Upgrade Target (Higher Plan) -->
            <Button
              v-else
              variant="default"
              class="w-full h-10 gap-1.5 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm transition-all"
              @click="openUpgradeDialog(plan)"
            >
              <Sparkles class="size-3.5" />
              <span>
                {{ $t('plans.upgradeNow', { plan: plan.name }) }}
              </span>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>

    <!-- ─── Request Upgrade Confirmation Dialog ───────────────────────────── -->
    <Dialog :open="isDialogOpen" @update:open="(val) => isDialogOpen = val">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2 text-lg">
            <Sparkles class="size-5 text-primary" />
            <span>{{ $t('plans.upgradeToPlan', { plan: selectedTargetPlan?.name }) }}</span>
          </DialogTitle>
          <DialogDescription class="text-xs text-muted-foreground">
            {{ $t('plans.confirmUpgradeDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="selectedTargetPlan" class="space-y-4 py-2 text-sm">
          <!-- Summary card inside dialog -->
          <div class="rounded-lg border border-border/70 bg-muted/20 p-4 space-y-2">
            <div class="flex items-center justify-between text-xs">
              <span class="text-muted-foreground">{{ $t('plans.targetPlan') }}</span>
              <span class="font-bold text-foreground">{{ selectedTargetPlan.name }}</span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-muted-foreground">{{ $t('plans.monthlyFee') }}</span>
              <span class="font-semibold text-foreground">${{ selectedTargetPlan.price }} / {{ selectedTargetPlan.billingInterval || 'month' }}</span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-muted-foreground">{{ $t('plans.capacity') }}</span>
              <span class="font-semibold text-primary">
                {{ selectedTargetPlan.maxMenuItems === -1 ? $t('plans.unlimitedItems') : $t('plans.itemsCountStr', { count: selectedTargetPlan.maxMenuItems }) }} • {{ $t('plans.slidesCountStr', { count: selectedTargetPlan.maxBannerSlides }) }}
              </span>
            </div>
          </div>

          <p class="text-xs text-muted-foreground leading-relaxed">
            {{ $t('plans.khqrCheckoutDesc') }}
          </p>
        </div>

        <DialogFooter class="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            class="text-xs"
            :disabled="isSubmittingPay"
            @click="isDialogOpen = false"
          >
            {{ $t('common.cancel') }}
          </Button>
          <Button
            type="button"
            class="text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
            :disabled="isSubmittingPay"
            @click="handleContinueToPay"
          >
            <RefreshCw v-if="isSubmittingPay" class="size-3.5 animate-spin" />
            <Sparkles v-else class="size-3.5" />
            <span>{{ isSubmittingPay ? $t('plans.preparingCheckout') : $t('plans.continueToPay') }}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { ConfirmDialog } from '@/components/shared'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Check,
  Sparkles,
  Clock,
  AlertCircle,
  XCircle,
  RefreshCw,
  BadgeCheck,
  UtensilsCrossed,
  Image,
  QrCode,
} from '@lucide/vue'
import * as upgradeApi from '@/api/upgrade'
import type {
  BillingInfoResponse,
  PlanTier,
  PlanUsage,
  PendingUpgradeRequest,
  CurrentPlanInfo,
} from '@/types/upgrade'

const router = useRouter()
const { locale } = useI18n()

// ─── Reactive State ──────────────────────────────────────────────────────────
const isLoading = ref(false)
const isCancelling = ref(false)
const isDialogOpen = ref(false)
const isSubmittingPay = ref(false)

const plans = ref<PlanTier[]>([])
const currentPlan = ref<CurrentPlanInfo>({
  id: '',
  name: 'Starter',
  price: 0,
  maxMenuItems: 20,
  maxBannerSlides: 3,
  hasInvoicing: false,
})
const usage = ref<PlanUsage>({
  menuItemCount: 0,
  maxMenuItems: 20,
  bannerSlideCount: 0,
  maxBannerSlides: 3,
})
const pendingRequest = ref<PendingUpgradeRequest | null>(null)
const selectedTargetPlan = ref<PlanTier | null>(null)

// ─── Computed Properties ────────────────────────────────────────────────────
const currentPlanName = computed(() => currentPlan.value.name || 'Starter')
const currentPlanPrice = computed(() => currentPlan.value.price || 0)

const sortedPlans = computed(() => {
  return [...plans.value].sort((a, b) => a.price - b.price)
})

const menuItemProgressPercent = computed(() => {
  if (usage.value.maxMenuItems === -1) return 20
  if (usage.value.maxMenuItems <= 0) return 100
  return Math.min(100, Math.round((usage.value.menuItemCount / usage.value.maxMenuItems) * 100))
})

const menuItemProgressColor = computed(() => {
  if (usage.value.maxMenuItems === -1) return 'bg-primary'
  if (usage.value.menuItemCount >= usage.value.maxMenuItems) return 'bg-destructive'
  if (menuItemProgressPercent.value >= 80) return 'bg-amber-500'
  return 'bg-primary'
})

const bannerSlideProgressPercent = computed(() => {
  if (usage.value.maxBannerSlides === -1) return 20
  if (usage.value.maxBannerSlides <= 0) return 100
  return Math.min(100, Math.round((usage.value.bannerSlideCount / usage.value.maxBannerSlides) * 100))
})

const bannerSlideProgressColor = computed(() => {
  if (usage.value.maxBannerSlides === -1) return 'bg-primary'
  if (usage.value.bannerSlideCount >= usage.value.maxBannerSlides) return 'bg-destructive'
  if (bannerSlideProgressPercent.value >= 80) return 'bg-amber-500'
  return 'bg-primary'
})

const isAtAnyLimit = computed(() => {
  const menuLimitHit = usage.value.maxMenuItems !== -1 && usage.value.menuItemCount >= usage.value.maxMenuItems
  const bannerLimitHit = usage.value.maxBannerSlides !== -1 && usage.value.bannerSlideCount >= usage.value.maxBannerSlides
  return menuLimitHit || bannerLimitHit
})

function isCurrentPlan(plan: PlanTier): boolean {
  if (currentPlan.value.id && plan.id === currentPlan.value.id) return true
  return plan.name.toLowerCase() === currentPlanName.value.toLowerCase()
}

function isLowerPlan(plan: PlanTier): boolean {
  if (isCurrentPlan(plan)) return false
  return plan.price < currentPlanPrice.value
}

function getPlanCardClasses(plan: PlanTier): string {
  if (isCurrentPlan(plan)) {
    return 'border-primary/60 bg-primary/[0.02] shadow-sm'
  }
  if (pendingRequest.value && pendingRequest.value.requestedPlanId === plan.id && pendingRequest.value.status === 'AWAITING_PAYMENT') {
    return 'border-blue-500/50 bg-blue-500/[0.02] shadow-sm'
  }
  if (pendingRequest.value && pendingRequest.value.requestedPlanId === plan.id) {
    return 'border-amber-500/50 bg-amber-500/[0.02] shadow-sm'
  }
  if (plan.price > currentPlanPrice.value) {
    return 'border-border/70 hover:border-primary/40 hover:shadow-md'
  }
  return 'border-border/40 opacity-75'
}

function formatDate(isoDateString?: string): string {
  if (!isoDateString) return ''
  try {
    const d = new Date(isoDateString)
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return isoDateString
  }
}

// ─── Actions & API Calls ────────────────────────────────────────────────────
async function loadBillingData() {
  isLoading.value = true
  try {
    const res: BillingInfoResponse = await upgradeApi.fetchBillingPlans()
    plans.value = res.plans
    currentPlan.value = res.currentPlan
    usage.value = res.usage
    pendingRequest.value = res.pendingRequest
  } catch (err: any) {
    toast.error('Failed to load subscription plan information.', {
      description: err.response?.data?.message || err.message,
    })
  } finally {
    isLoading.value = false
  }
}

function openUpgradeDialog(plan: PlanTier) {
  selectedTargetPlan.value = plan
  isDialogOpen.value = true
}

async function handleContinueToPay() {
  if (!selectedTargetPlan.value) return

  isSubmittingPay.value = true
  try {
    const res = await upgradeApi.initiatePaidUpgrade(selectedTargetPlan.value.id)
    isDialogOpen.value = false
    router.push({
      name: 'billing-pay',
      params: { requestId: res.requestId },
    })
  } catch (err: any) {
    const errorMsg =
      err.response?.data?.message || err.message || 'Failed to initiate upgrade payment'
    toast.error('Payment Initialization Failed', {
      description: errorMsg,
    })
  } finally {
    isSubmittingPay.value = false
  }
}

function resumeAwaitingPayment() {
  if (!pendingRequest.value || pendingRequest.value.status !== 'AWAITING_PAYMENT') return
  router.push({
    name: 'billing-pay',
    params: { requestId: pendingRequest.value.id },
  })
}

async function handleCancelRequest() {
  if (!pendingRequest.value) return
  const isAwaitingPayment = pendingRequest.value.status === 'AWAITING_PAYMENT'

  isCancelling.value = true
  try {
    await upgradeApi.cancelUpgradeRequest(pendingRequest.value.id)
    toast.success(
      isAwaitingPayment
        ? 'Payment cancelled. Upgrade request has been cancelled.'
        : 'Upgrade request cancelled.',
    )
    await loadBillingData()
  } catch (err: any) {
    toast.error('Failed to cancel upgrade request', {
      description: err.response?.data?.message || err.message,
    })
  } finally {
    isCancelling.value = false
  }
}

onMounted(() => {
  loadBillingData()
})
</script>
