import { createI18n } from 'vue-i18n'
import { getCookie, setCookie } from '@/lib/cookies'

export type AppLocale = 'en' | 'km'

const LOCALE_COOKIE_KEY = 'locale'
const LOCALE_STORAGE_KEY = 'locale'

/**
 * Resolves initial locale in priority:
 * 1. Cookie ('locale')
 * 2. localStorage ('locale')
 * 3. Browser navigator.language
 * 4. 'en' fallback
 */
export function resolveInitialLocale(): AppLocale {
  // 1. Check Cookie
  const cookieLocale = getCookie(LOCALE_COOKIE_KEY)
  if (cookieLocale === 'en' || cookieLocale === 'km') {
    return cookieLocale
  }

  // 2. Check localStorage
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
      if (stored === 'en' || stored === 'km') {
        // Sync to cookie for future SSR/edge compatibility
        setCookie(LOCALE_COOKIE_KEY, stored, 365, '/')
        return stored
      }
    } catch {
      // Storage access may be blocked
    }
  }

  // 3. Check browser navigator.language
  if (typeof navigator !== 'undefined' && navigator.language) {
    const navLang = navigator.language.toLowerCase()
    if (navLang.startsWith('km')) {
      setCookie(LOCALE_COOKIE_KEY, 'km', 365, '/')
      return 'km'
    }
    if (navLang.startsWith('en')) {
      setCookie(LOCALE_COOKIE_KEY, 'en', 365, '/')
      return 'en'
    }
  }

  // 4. Default fallback
  setCookie(LOCALE_COOKIE_KEY, 'en', 365, '/')
  return 'en'
}

export const defaultLocale: AppLocale = resolveInitialLocale()

// Initial DOM sync on module load
if (typeof document !== 'undefined') {
  document.documentElement.lang = defaultLocale
  if (defaultLocale === 'km') {
    document.documentElement.classList.add('font-khmer')
  } else {
    document.documentElement.classList.remove('font-khmer')
  }
}

// Locale lazy loaders - Vite will bundle each locale as its own dynamic chunk
const localeLoaders: Record<AppLocale, () => Promise<{ default: Record<string, any> }>> = {
  en: () => import('./locales/en.json'),
  km: () => import('./locales/km.json'),
}

// Module-level caches
const messagesCache = new Map<AppLocale, Record<string, any>>()
const installedLocales = new Set<AppLocale>()
const inFlightLoads = new Map<AppLocale, Promise<Record<string, any>>>()

/**
 * Dynamic import and cache locale messages.
 * Switching back to an already-loaded locale does not re-fetch or re-parse.
 */
export async function loadLocaleMessages(lang: AppLocale): Promise<Record<string, any>> {
  if (messagesCache.has(lang)) {
    return messagesCache.get(lang)!
  }

  if (inFlightLoads.has(lang)) {
    return inFlightLoads.get(lang)!
  }

  const loader = localeLoaders[lang]
  if (!loader) {
    throw new Error(`Unsupported locale: ${lang}`)
  }

  const loadPromise = loader()
    .then((module) => {
      const messages = module.default
      messagesCache.set(lang, messages)
      inFlightLoads.delete(lang)
      return messages
    })
    .catch((err) => {
      inFlightLoads.delete(lang)
      throw err
    })

  inFlightLoads.set(lang, loadPromise)
  return loadPromise
}

const i18n = createI18n({
  legacy: false,
  locale: defaultLocale,
  fallbackLocale: 'en',
  messages: {},
})

/**
 * Switches the active app locale, lazily loading the messages if not already cached.
 * Only calls i18n.global.setLocaleMessage() on the first load of a locale.
 */
export async function setAppLocale(lang: AppLocale): Promise<void> {
  const global = i18n.global as any

  // 1. Only call setLocaleMessage the first time a locale is loaded
  if (!installedLocales.has(lang)) {
    const messages = await loadLocaleMessages(lang)
    global.setLocaleMessage(lang, messages)
    installedLocales.add(lang)
  }

  // 2. Reactively switch active locale
  if (typeof global.locale === 'object' && 'value' in global.locale) {
    global.locale.value = lang
  } else {
    global.locale = lang
  }

  // 3. Persist to cookie (1 year, path=/) and localStorage
  setCookie(LOCALE_COOKIE_KEY, lang, 365, '/')
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, lang)
    } catch {
      // Ignore storage access errors
    }
  }

  // 4. Update DOM html attributes and Khmer font class
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang
    if (lang === 'km') {
      document.documentElement.classList.add('font-khmer')
    } else {
      document.documentElement.classList.remove('font-khmer')
    }
  }
}

/**
 * Bootstrap helper to ensure initial locale messages are loaded before app mounts.
 */
export async function initI18n(): Promise<void> {
  await setAppLocale(defaultLocale)
}

export default i18n
