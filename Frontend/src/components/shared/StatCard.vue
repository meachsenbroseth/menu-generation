<template>
  <Card
    :class="cn(
      'stat-card group relative overflow-hidden transition-all duration-200 border-border/60 shadow-xs',
      accentHover && 'hover:-translate-y-0.5 hover:shadow-md',
      props.class
    )"
  >
    <!-- Top accent border on hover -->
    <div
      v-if="accentHover"
      :class="cn(
        'absolute inset-x-0 top-0 h-0.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 bg-gradient-to-r',
        gradientClasses
      )"
    />

    <CardHeader class="flex flex-row items-center justify-between pb-2 space-y-0">
      <CardTitle class="text-sm font-medium text-muted-foreground truncate">
        {{ title }}
      </CardTitle>
      <div
        v-if="icon || $slots.icon"
        :class="cn(
          'flex size-8 sm:size-9 items-center justify-center rounded-lg transition-transform duration-200',
          accentHover && 'group-hover:scale-110',
          iconColorClasses
        )"
      >
        <slot name="icon">
          <component :is="icon" class="size-4 sm:size-5" />
        </slot>
      </div>
      <slot name="action" />
    </CardHeader>

    <CardContent class="space-y-1">
      <!-- Loading Skeleton -->
      <template v-if="loading">
        <Skeleton class="h-7 w-28" />
        <Skeleton class="h-3.5 w-36" />
      </template>

      <!-- Loaded Content -->
      <template v-else>
        <slot>
          <div v-if="value !== undefined" class="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {{ value }}
          </div>
        </slot>

        <slot name="subtitle">
          <p v-if="subtitle" class="text-xs font-medium text-muted-foreground tabular-nums">
            {{ subtitle }}
          </p>
        </slot>
      </template>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface Props {
  title: string
  value?: string | number
  subtitle?: string
  icon?: Component | any
  iconColor?: 'emerald' | 'blue' | 'amber' | 'primary' | 'destructive' | 'purple' | string
  accentHover?: boolean
  loading?: boolean
  class?: string
}

const props = withDefaults(defineProps<Props>(), {
  value: undefined,
  subtitle: undefined,
  icon: undefined,
  iconColor: 'primary',
  accentHover: false,
  loading: false,
  class: '',
})

const iconColorClasses = computed(() => {
  switch (props.iconColor) {
    case 'emerald':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
    case 'blue':
      return 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
    case 'amber':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
    case 'destructive':
      return 'bg-destructive/10 text-destructive'
    case 'purple':
      return 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
    case 'primary':
    default:
      return 'bg-primary/10 text-primary'
  }
})

const gradientClasses = computed(() => {
  switch (props.iconColor) {
    case 'emerald':
      return 'from-emerald-500/0 via-emerald-500/60 to-emerald-500/0'
    case 'blue':
      return 'from-blue-500/0 via-blue-500/60 to-blue-500/0'
    case 'amber':
      return 'from-amber-500/0 via-amber-500/60 to-amber-500/0'
    case 'destructive':
      return 'from-destructive/0 via-destructive/60 to-destructive/0'
    case 'purple':
      return 'from-purple-500/0 via-purple-500/60 to-purple-500/0'
    case 'primary':
    default:
      return 'from-primary/0 via-primary/60 to-primary/0'
  }
})
</script>
