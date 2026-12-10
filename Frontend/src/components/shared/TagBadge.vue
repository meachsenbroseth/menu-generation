<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { cn } from '@/lib/utils'
import type { Tag } from '@/types/menu'

const props = withDefaults(
  defineProps<{
    tag: Tag
    size?: 'sm' | 'md'
    class?: string
  }>(),
  {
    size: 'sm',
  },
)

const { locale } = useI18n()

const label = computed(() => {
  if (!props.tag) return ''
  if (locale.value.startsWith('km')) {
    return props.tag.nameKm?.trim() || props.tag.name
  }
  return props.tag.name
})

const color = computed(() => {
  const value = props.tag?.color?.trim() ?? ''
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : null
})

function contrastColor(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255

  const channel = (value: number) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4

  const luminance = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  return luminance > 0.55 ? '#111827' : '#FFFFFF'
}

const badgeStyle = computed(() => {
  if (!color.value) return undefined
  return {
    backgroundColor: color.value,
    borderColor: color.value,
    color: contrastColor(color.value),
  }
})
</script>

<template>
  <span
    v-if="label"
    class="inline-flex w-fit shrink-0 items-center gap-1 rounded-full border font-semibold leading-none whitespace-nowrap"
    :class="
      cn(
        size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[10px]',
        !color && 'border-border bg-muted text-muted-foreground',
        props.class,
      )
    "
    :style="badgeStyle"
    :title="label"
  >
    <span class="size-1.5 rounded-full bg-current opacity-60" aria-hidden="true" />
    {{ label }}
  </span>
</template>
