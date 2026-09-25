<template>
  <!-- Compact Toggle Variant (e.g. Header / Landing / Compact toolbars) -->
  <Button
    v-if="variant === 'compact'"
    variant="outline"
    size="sm"
    :class="cn('h-8 sm:h-9 px-2.5 rounded-lg border-border/80 hover:bg-accent/60 font-medium text-xs flex items-center gap-1.5 cursor-pointer transition-colors', props.class)"
    :disabled="isSwitching"
    :title="currentLocale === 'en' ? 'Switch to Khmer (ប្តូរជាភាសាខ្មែរ)' : 'Switch to English'"
    :aria-label="currentLocale === 'en' ? 'Switch to Khmer' : 'Switch to English'"
    @click="toggleLocale"
  >
    <Globe class="size-3.5 text-primary" :class="{ 'animate-spin': isSwitching }" />
    <span :class="currentLocale === 'en' ? 'font-bold text-primary' : 'text-muted-foreground'">EN</span>
    <span class="text-muted-foreground/50">/</span>
    <span :class="currentLocale === 'km' ? 'font-bold text-primary font-khmer' : 'text-muted-foreground font-khmer'">ខ្មែរ</span>
  </Button>

  <!-- Dropdown Menu Variant (e.g. Sidebar / Navigation / Settings) -->
  <DropdownMenu v-else>
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="sm"
        :disabled="isSwitching"
        :class="cn('h-8 gap-1.5 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground border border-border/50 bg-background/50 hover:bg-accent', props.class)"
        aria-label="Select Language"
      >
        <Globe class="size-3.5 text-primary" :class="{ 'animate-spin': isSwitching }" />
        <span :class="{ 'font-khmer': currentLocale === 'km' }">{{ currentLanguageLabel }}</span>
        <ChevronDown class="size-3 opacity-60 ml-0.5" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-36 text-xs">
      <DropdownMenuItem
        class="flex items-center justify-between cursor-pointer py-1.5"
        :class="{ 'font-semibold text-primary bg-primary/5': currentLocale === 'en' }"
        @click="changeLocale('en')"
      >
        <span class="flex items-center gap-2">
          <span>🇬🇧</span>
          <span>English</span>
        </span>
        <Check v-if="currentLocale === 'en'" class="size-3.5 text-primary" />
      </DropdownMenuItem>
      <DropdownMenuItem
        class="flex items-center justify-between cursor-pointer py-1.5 font-khmer"
        :class="{ 'font-semibold text-primary bg-primary/5': currentLocale === 'km' }"
        @click="changeLocale('km')"
      >
        <span class="flex items-center gap-2">
          <span>🇰🇭</span>
          <span>ភាសាខ្មែរ</span>
        </span>
        <Check v-if="currentLocale === 'km'" class="size-3.5 text-primary" />
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Globe, ChevronDown, Check } from '@lucide/vue'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { setAppLocale, type AppLocale } from '@/i18n'

interface Props {
  variant?: 'dropdown' | 'compact'
  class?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'dropdown',
  class: '',
})

const { locale } = useI18n()
const isSwitching = ref(false)

const currentLocale = computed(() => locale.value as AppLocale)

const currentLanguageLabel = computed(() => {
  return currentLocale.value === 'km' ? 'ភាសាខ្មែរ' : 'English'
})

async function changeLocale(lang: AppLocale) {
  if (currentLocale.value === lang || isSwitching.value) return
  try {
    isSwitching.value = true
    await setAppLocale(lang)
  } finally {
    isSwitching.value = false
  }
}

async function toggleLocale() {
  const nextLang: AppLocale = currentLocale.value === 'en' ? 'km' : 'en'
  await changeLocale(nextLang)
}
</script>
