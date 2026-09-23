<template>
  <div class="flex flex-col gap-5 sm:gap-6 pb-20">
    <!-- ─── Page Header Pattern (Matches Dashboard/Menu/UpgradePlan) ───────── -->
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Complete Upgrade Payment
          </h1>
          <Badge
            variant="outline"
            class="border-primary/40 bg-primary/10 text-xs font-semibold text-primary shrink-0"
          >
            KHQR Checkout
          </Badge>
        </div>
        <p class="text-sm text-muted-foreground mt-1 max-w-2xl">
          Scan the ABA KHQR code below with ABA Mobile or any KHQR banking app for instant plan activation.
        </p>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <Button
          variant="outline"
          size="sm"
          class="h-9 gap-1.5 text-xs"
          as-child
        >
          <router-link to="/billing">
            <ArrowLeft class="size-3.5" />
            <span>Back to Plans</span>
          </router-link>
        </Button>
      </div>
    </div>

    <!-- ─── Loading Skeleton State ────────────────────────────────────────── -->
    <div v-if="isLoading" class="mx-auto w-full max-w-xl">
      <Card class="border-border/70 shadow-sm p-6 sm:p-8 space-y-6">
        <div class="space-y-2 text-center flex flex-col items-center">
          <Skeleton class="h-6 w-48" />
          <Skeleton class="h-4 w-72" />
        </div>
        <div class="flex justify-center">
          <Skeleton class="size-72 sm:size-80 rounded-xl" />
        </div>
        <div class="space-y-3">
          <Skeleton class="h-10 w-full" />
          <Skeleton class="h-10 w-full" />
        </div>
      </Card>
    </div>

    <!-- ─── Error / Not Found / Cancelled State ────────────────────────────── -->
    <div v-else-if="errorMessage" class="mx-auto w-full max-w-xl">
      <Card
        class="border-destructive/30 bg-destructive/5 p-8 text-center space-y-4"
        role="alert"
        aria-live="assertive"
      >
        <div class="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle class="size-6" />
        </div>
        <div class="space-y-1">
          <h2 class="text-lg font-bold text-foreground">
            {{ requestData?.status === 'CANCELLED' ? 'Upgrade Request Cancelled' : requestData?.status === 'EXPIRED' ? 'Payment Session Expired' : requestData?.status === 'REJECTED' ? 'Upgrade Request Rejected' : 'Unable to Process Payment' }}
          </h2>
          <p class="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
            {{ errorMessage }}
          </p>
        </div>
        <div class="pt-2 flex justify-center gap-3">
          <Button
            variant="default"
            size="sm"
            class="h-9 text-xs"
            as-child
          >
            <router-link to="/billing">
              <ArrowLeft class="mr-1.5 size-3.5" />
              <span>Return to Subscription Plans</span>
            </router-link>
          </Button>
        </div>
      </Card>
    </div>

    <!-- ─── Payment Confirmed / Success State ─────────────────────────────── -->
    <div v-else-if="isPaymentSuccess" class="mx-auto w-full max-w-xl">
      <Card class="border-emerald-500/30 bg-card shadow-sm overflow-hidden text-center">
        <div class="bg-emerald-500/10 border-b border-emerald-500/20 py-8 px-6 flex flex-col items-center justify-center space-y-3">
          <div class="size-16 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center ring-8 ring-emerald-500/10 animate-in zoom-in-50 duration-300">
            <CheckCircle2 class="size-8" />
          </div>
          <div>
            <h2 class="text-xl font-bold tracking-tight text-foreground">
              Payment Confirmed!
            </h2>
            <p class="text-xs text-muted-foreground mt-1 max-w-sm mx-auto leading-relaxed">
              Your restaurant subscription has been successfully upgraded to
              <strong class="text-foreground font-semibold">{{ requestData?.requestedPlanName }}</strong>.
            </p>
          </div>
          <Badge class="bg-emerald-600 hover:bg-emerald-600 text-white text-xs font-semibold px-3 py-1">
            Active &amp; Unlocked
          </Badge>
        </div>

        <CardContent class="p-6 space-y-4 text-left">
          <div class="rounded-lg border border-border/70 bg-muted/20 p-4 space-y-2.5 text-xs">
            <div class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">Activated Plan:</span>
              <span class="font-bold text-foreground text-sm text-right">{{ requestData?.requestedPlanName }}</span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">Amount Paid:</span>
              <span class="font-semibold text-foreground tabular-nums">
                ${{ (requestData?.amount || requestData?.requestedPlanPrice || 0).toFixed(2) }} USD
              </span>
            </div>
            <div v-if="requestData?.tranId" class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">Transaction Ref:</span>
              <span class="font-mono text-foreground break-all text-right">{{ requestData.tranId }}</span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">Billing Interval:</span>
              <span class="font-medium text-foreground">Monthly Recurring</span>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              variant="default"
              class="w-full h-10 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
              as-child
            >
              <router-link to="/billing">
                <Sparkles class="mr-1.5 size-3.5" />
                <span>View Subscription Status</span>
              </router-link>
            </Button>
            <Button
              variant="outline"
              class="w-full h-10 text-xs font-semibold"
              as-child
            >
              <router-link to="/dashboard">
                <span>Go to Dashboard</span>
              </router-link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- ─── Active KHQR Checkout Section (Flat layout, no outer card) ─────── -->
    <div v-else-if="requestData" class="mx-auto w-full max-w-xl flex flex-col items-center text-center space-y-4">
      <!-- Clean, visually light target plan & price header line -->
      <div class="text-sm font-medium text-muted-foreground flex items-center justify-center gap-2 flex-wrap">
        <span>Upgrade to <strong class="text-foreground font-semibold">{{ requestData.requestedPlanName }}</strong></span>
        <span class="text-muted-foreground/60">•</span>
        <span class="font-bold text-foreground tabular-nums">
          ${{ (requestData.amount || requestData.requestedPlanPrice || 0).toFixed(2) }} USD
        </span>
        <span class="text-xs text-muted-foreground">/ month</span>
      </div>

      <!-- ABA KHQR Code (The single lightly framed element) -->
      <KhqrCard :qr-image="requestData.qrImage" />

      <!-- Reference & Copy -->
      <div
        v-if="requestData.tranId"
        class="flex items-center justify-center gap-1.5 text-[11px] font-mono text-muted-foreground flex-wrap pt-0.5"
      >
        <span>Ref:</span>
        <span class="font-semibold text-foreground select-all break-all">{{ requestData.tranId }}</span>
        <button
          type="button"
          class="p-1 rounded hover:text-foreground hover:bg-muted text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          title="Copy reference ID"
          aria-label="Copy reference ID"
          @click="copyTranId"
        >
          <Copy class="size-3" />
        </button>
      </div>

      <!-- Real-time Polling Status Pill -->
      <div
        class="flex items-center gap-2 text-xs text-primary font-medium bg-primary/10 border border-primary/20 px-4 py-1.5 rounded-full shadow-2xs"
        role="status"
        aria-live="polite"
      >
        <RefreshCw class="size-3.5 animate-spin" aria-hidden="true" />
        <span>Waiting for payment confirmation...</span>
      </div>
      <p class="text-[11px] text-muted-foreground max-w-sm">
        Keep this window open. Your plan activates automatically upon payment.
      </p>

      <!-- Action Buttons -->
      <div class="flex flex-col sm:flex-row items-center gap-2.5 w-full max-w-[360px] pt-1">
        <a
          v-if="requestData.abapayDeeplink"
          :href="requestData.abapayDeeplink"
          target="_blank"
          rel="noopener noreferrer"
          class="w-full sm:flex-1 inline-flex items-center justify-center gap-1.5 h-10 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-md transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ExternalLink class="size-3.5" aria-hidden="true" />
          <span>Open in ABA Mobile</span>
        </a>

        <Button
          variant="outline"
          class="w-full sm:w-auto h-10 text-xs gap-1.5 border-border/80"
          :disabled="isCheckingPayment"
          :aria-busy="isCheckingPayment"
          @click="handleManualCheck"
        >
          <RefreshCw class="size-3.5" :class="{ 'animate-spin': isCheckingPayment }" aria-hidden="true" />
          <span>Check Status</span>
        </Button>
      </div>

      <!-- Cancel Payment: Plain text link / ghost button below actions -->
      <div class="pt-2">
        <Button
          variant="ghost"
          size="sm"
          class="h-8 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          :disabled="isCancelling"
          :aria-busy="isCancelling"
          @click="handleCancelPayment"
        >
          <XCircle class="mr-1.5 size-3.5" aria-hidden="true" />
          <span>{{ isCancelling ? 'Cancelling payment...' : 'Cancel Payment' }}</span>
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import {
  Card,
  CardContent,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  Sparkles,
  AlertCircle,
  XCircle,
} from '@lucide/vue'
import * as upgradeApi from '@/api/upgrade'
import { useAuthStore } from '@/stores/auth'
import type { PendingUpgradeRequest } from '@/types/upgrade'
import KhqrCard from '@/components/payment/KhqrCard.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const requestId = computed<string>(() => {
  return (route.params.requestId as string) || (route.query.requestId as string) || ''
})
const isLoading = ref(true)
const errorMessage = ref<string | null>(null)
const isCheckingPayment = ref(false)
const isPaymentSuccess = ref(false)
const isCancelling = ref(false)
const requestData = ref<PendingUpgradeRequest | null>(null)

let pollingTimer: any = null

// ─── Fetch Request on Mount ──────────────────────────────────────────────────
async function loadRequest() {
  if (!requestId.value) {
    errorMessage.value = 'Invalid or missing upgrade request identifier.'
    isLoading.value = false
    return
  }

  isLoading.value = true
  errorMessage.value = null

  try {
    const data = await upgradeApi.fetchUpgradeRequestById(requestId.value)
    requestData.value = data

    if (data.status === 'APPROVED') {
      isPaymentSuccess.value = true
      authStore.fetchMe(true)
    } else if (data.status === 'CANCELLED') {
      errorMessage.value = 'This upgrade request has been cancelled.'
    } else if (data.status === 'REJECTED') {
      errorMessage.value = 'This upgrade request was rejected.'
    } else if (data.status === 'EXPIRED') {
      errorMessage.value = 'This payment session has expired. Please initiate a new upgrade request.'
    } else {
      // Status is AWAITING_PAYMENT or PENDING
      startPolling()
    }
  } catch (err: any) {
    const status = err.response?.status
    if (status === 404) {
      errorMessage.value = 'The requested upgrade checkout could not be found or has expired.'
    } else {
      errorMessage.value = err.response?.data?.message || 'Failed to load upgrade request details.'
    }
  } finally {
    isLoading.value = false
  }
}

watch(
  () => requestId.value,
  (newVal) => {
    if (newVal) {
      loadRequest()
    }
  },
)

// ─── Real-time Polling ───────────────────────────────────────────────────────
function startPolling() {
  stopPolling()
  pollingTimer = setInterval(async () => {
    await checkPayment(false)
  }, 3000)
}

function stopPolling() {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
}

async function checkPayment(showToast = false) {
  if (!requestId.value || isCheckingPayment.value || isPaymentSuccess.value) return

  isCheckingPayment.value = true
  try {
    const res = await upgradeApi.verifyUpgradePayment(requestId.value)
    if (res.upgraded || res.status === 'APPROVED') {
      stopPolling()
      isPaymentSuccess.value = true
      toast.success(res.message || 'Payment confirmed! Plan upgraded successfully.')
      // Refresh current user in Pinia store so permissions and layout update immediately
      authStore.fetchMe(true)
    } else if (showToast) {
      toast.info('Payment not detected yet. Please scan the KHQR code to complete checkout.')
    }
  } catch (err: any) {
    if (showToast) {
      toast.error(err.response?.data?.message || 'Failed to check payment status.')
    }
  } finally {
    isCheckingPayment.value = false
  }
}

function handleManualCheck() {
  checkPayment(true)
}

// ─── Copy Transaction ID ─────────────────────────────────────────────────────
async function copyTranId() {
  if (!requestData.value?.tranId) return
  try {
    await navigator.clipboard.writeText(requestData.value.tranId)
    toast.success('Transaction reference copied to clipboard.')
  } catch {
    toast.error('Failed to copy to clipboard.')
  }
}

// ─── Cancel Payment & Return ─────────────────────────────────────────────────
async function handleCancelPayment() {
  // 1. Immediately stop the polling timer so no further status checks happen
  stopPolling()

  if (!requestId.value) {
    router.push('/billing')
    return
  }

  isCancelling.value = true
  try {
    // 2. Call backend cancel endpoint to terminate transaction before navigating
    await upgradeApi.cancelUpgradeRequest(requestId.value)
    // 4. Show toast confirming cancellation
    toast.success('Payment cancelled. Upgrade request has been cancelled.')
    // 4. Navigate back to /billing
    router.push('/billing')
  } catch (err: any) {
    toast.error('Failed to cancel payment', {
      description: err.response?.data?.message || err.message,
    })
  } finally {
    isCancelling.value = false
  }
}

onMounted(() => {
  loadRequest()
})

onUnmounted(() => {
  stopPolling()
})
</script>