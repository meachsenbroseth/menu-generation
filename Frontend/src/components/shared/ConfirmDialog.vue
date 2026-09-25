<template>
  <AlertDialog :open="open" @update:open="(val: boolean) => emit('update:open', val)">
    <AlertDialogTrigger v-if="$slots.trigger" as-child>
      <slot name="trigger" />
    </AlertDialogTrigger>
    <AlertDialogContent class="sm:max-w-md">
      <AlertDialogHeader>
        <AlertDialogTitle class="flex items-center gap-2">
          <slot name="icon">
            <component
              :is="icon"
              v-if="icon"
              :class="cn('size-5', variant === 'destructive' ? 'text-destructive' : 'text-primary')"
            />
          </slot>
          <span>{{ title }}</span>
        </AlertDialogTitle>
        <AlertDialogDescription class="text-sm text-muted-foreground leading-relaxed pt-1">
          <slot>
            {{ description }}
          </slot>
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter class="gap-2 sm:gap-0 pt-2">
        <AlertDialogCancel :disabled="loading" @click="emit('cancel')">
          {{ cancelText || $t('common.cancel') }}
        </AlertDialogCancel>
        <AlertDialogAction
          :class="cn(
            variant === 'destructive'
              ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
              : 'bg-primary text-primary-foreground hover:bg-primary/90'
          )"
          :disabled="loading"
          @click.prevent="emit('confirm')"
        >
          <Loader2 v-if="loading" class="mr-1.5 size-3.5 animate-spin" />
          <span>{{ confirmText || (variant === 'destructive' ? $t('common.delete') : $t('common.confirm')) }}</span>
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Loader2 } from '@lucide/vue'
import { cn } from '@/lib/utils'

interface Props {
  open?: boolean
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: 'destructive' | 'default'
  loading?: boolean
  icon?: Component | any
}

withDefaults(defineProps<Props>(), {
  open: false,
  description: '',
  confirmText: undefined,
  cancelText: undefined,
  variant: 'destructive',
  loading: false,
  icon: undefined,
})

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()
</script>
