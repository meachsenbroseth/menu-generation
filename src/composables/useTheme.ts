// composables/useTheme.ts
import { ref, watch } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'system'

const THEME_STORAGE_KEY = 'menugen-theme'

function getSystemPrefersDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function applyTheme(mode: ThemeMode) {
  const isDark = mode === 'dark' || (mode === 'system' && getSystemPrefersDark())
  document.documentElement.classList.toggle('dark', isDark)
}

// Module-level ref — shared across every component that imports this,
// so it's a single source of truth instead of per-component state.
const theme = ref<ThemeMode>((localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode) || 'light')

// Apply immediately on module load (covers full page reloads / first paint)
applyTheme(theme.value)

// Keep in sync with OS-level changes when in "system" mode
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (theme.value === 'system') applyTheme('system')
})

watch(theme, (mode) => {
  localStorage.setItem(THEME_STORAGE_KEY, mode)
  applyTheme(mode)
})

export function useTheme() {
  return { theme }
}