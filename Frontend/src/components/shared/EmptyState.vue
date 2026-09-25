<template>
  <div :class="cn('flex flex-col items-center justify-center py-12 sm:py-16 text-center px-4', props.class)">
    <div
      v-if="icon || $slots.icon"
      class="flex size-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground mb-3"
    >
      <slot name="icon">
        <component :is="icon" class="size-6 opacity-70" />
      </slot>
    </div>

    <h3 class="text-sm font-semibold text-foreground">
      <slot name="title">{{ title }}</slot>
    </h3>

    <p v-if="description || $slots.description" class="text-xs text-muted-foreground mt-1 max-w-sm">
      <slot name="description">{{ description }}</slot>
    </p>

    <div v-if="actionText || $slots.action" class="mt-4">
      <slot name="action">
        <Button size="sm" variant="outline" @click="emit('action')">
          {{ actionText }}
        </Button>
      </slot>
    </div>

    <slot />
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Props {
  title?: string
  description?: string
  icon?: Component | any
  actionText?: string
  class?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  description: '',
  icon: undefined,
  actionText: '',
  class: '',
})

const emit = defineEmits<{
  (e: 'action'): void
}>()
</script>
