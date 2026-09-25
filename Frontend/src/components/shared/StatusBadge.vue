<template>
  <Badge
    :variant="badgeVariant"
    :class="cn('gap-1.5 text-xs font-medium inline-flex items-center', colorClasses, props.class)"
  >
    <span
      v-if="showDot"
      :class="cn('size-1.5 shrink-0 rounded-full', dotColorClasses)"
    />
    <slot>
      <span>{{ displayLabel }}</span>
    </slot>
  </Badge>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface Props {
  status?: string | boolean | null
  label?: string
  dot?: boolean
  variant?: 'outline' | 'secondary' | 'default'
  class?: string
}

const props = withDefaults(defineProps<Props>(), {
  status: '',
  label: undefined,
  dot: undefined,
  variant: undefined,
  class: '',
})

const { t } = useI18n()

const normalizedStatus = computed(() => {
  if (typeof props.status === 'boolean') {
    return props.status ? 'ENABLED' : 'DISABLED'
  }
  return (props.status || '').toUpperCase()
})

const badgeVariant = computed(() => {
  if (props.variant) return props.variant
  return 'outline'
})

const showDot = computed(() => {
  if (props.dot !== undefined) return props.dot
  // Default show dot for life-cycle and boolean statuses
  return [
    'ACTIVE',
    'SUSPENDED',
    'ENABLED',
    'DISABLED',
    'PENDING',
    'APPROVED',
    'REJECTED',
    'AWAITING_PAYMENT',
    'PAID',
  ].includes(normalizedStatus.value)
})

const dotColorClasses = computed(() => {
  switch (normalizedStatus.value) {
    case 'ACTIVE':
    case 'ENABLED':
    case 'APPROVED':
    case 'PAID':
    case 'CASH':
      return 'bg-emerald-500'
    case 'SUSPENDED':
    case 'DISABLED':
    case 'REJECTED':
      return 'bg-destructive'
    case 'PENDING':
      return 'bg-amber-500'
    case 'AWAITING_PAYMENT':
    case 'KHQR':
      return 'bg-blue-500'
    case 'CARD':
      return 'bg-purple-500'
    default:
      return 'bg-muted-foreground'
  }
})

const colorClasses = computed(() => {
  switch (normalizedStatus.value) {
    case 'ACTIVE':
    case 'ENABLED':
    case 'APPROVED':
    case 'PAID':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
    case 'SUSPENDED':
    case 'DISABLED':
    case 'REJECTED':
      return 'border-destructive/30 bg-destructive/10 text-destructive'
    case 'PENDING':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
    case 'AWAITING_PAYMENT':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
    case 'KHQR':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case 'CASH':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case 'CARD':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
    default:
      return 'border-border/60 bg-muted/40 text-muted-foreground'
  }
})

const displayLabel = computed(() => {
  if (props.label) return props.label

  switch (normalizedStatus.value) {
    case 'ACTIVE':
      return t('users.statusActive')
    case 'SUSPENDED':
      return t('users.statusSuspended')
    case 'ENABLED':
      return t('common.enabled')
    case 'DISABLED':
      return t('common.disabled')
    case 'PENDING':
      return t('users.pendingApproval')
    case 'APPROVED':
      return t('common.approved')
    case 'PAID':
      return t('users.paidAndUpgraded')
    case 'REJECTED':
      return t('common.rejected')
    case 'AWAITING_PAYMENT':
      return t('users.awaitingPayment')
    default:
      return props.status ? String(props.status) : ''
  }
})
</script>
