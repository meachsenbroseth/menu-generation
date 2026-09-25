import { useGtag } from 'vue-gtag-next'

/**
 * Returns true if Google Analytics 4 is enabled and configured with an ID
 * and running in a browser environment with the global gtag function.
 */
export function isAnalyticsEnabled(): boolean {
  return Boolean(
    import.meta.env.VITE_GA_MEASUREMENT_ID &&
    typeof window !== 'undefined' &&
    typeof (window as any).gtag === 'function'
  )
}

export interface PageViewParams {
  page_title?: string
  page_location?: string
  page_path?: string
  [key: string]: any
}

/**
 * Sends a pageview event to Google Analytics 4.
 */
export function trackPageView(params?: PageViewParams) {
  if (!isAnalyticsEnabled()) return
  try {
    const gtag = useGtag()
    const payload = params || {
      page_title: typeof document !== 'undefined' ? document.title : '',
      page_location: typeof window !== 'undefined' ? window.location.href : '',
      page_path: typeof window !== 'undefined' ? window.location.pathname + window.location.search : '',
    }
    gtag.pageview(payload)
  } catch (err) {
    console.debug('[Analytics] Failed to track page view:', err)
  }
}

/**
 * Sends a custom event to Google Analytics 4.
 */
export function trackEvent(eventName: string, params?: Record<string, any>) {
  if (!isAnalyticsEnabled()) return
  try {
    const gtag = useGtag()
    gtag.event(eventName, params)
  } catch (err) {
    console.debug(`[Analytics] Failed to track event '${eventName}':`, err)
  }
}

/**
 * Tracks CTA clicks on the landing page or other public pages.
 */
export function trackCtaClick(
  ctaName: string,
  location: string,
  extra?: Record<string, any>
) {
  trackEvent('cta_click', {
    cta_name: ctaName,
    location,
    event_category: 'engagement',
    event_label: `${ctaName} (${location})`,
    ...extra,
  })
}

/**
 * Tracks a menu item detail view on /m/:slug.
 */
export interface MenuItemViewData {
  id: string | number
  name: string
  priceUsd?: number
  priceKhr?: number
  categoryId?: string
  category?: string
  restaurantSlug?: string
  restaurantName?: string
  tableNumber?: string
}

export function trackMenuItemView(data: MenuItemViewData) {
  trackEvent('menu_item_view', {
    item_id: String(data.id),
    item_name: data.name,
    item_price_usd: data.priceUsd ?? null,
    item_price_khr: data.priceKhr ?? null,
    category_id: data.categoryId ?? null,
    category_name: data.category ?? null,
    restaurant_slug: data.restaurantSlug ?? null,
    restaurant_name: data.restaurantName ?? null,
    table_number: data.tableNumber ?? null,
  })
}

/**
 * Tracks category filter usage on /m/:slug.
 */
export function trackCategoryFilter(
  categoryName: string,
  categoryId?: string,
  restaurantSlug?: string
) {
  trackEvent('category_filter_used', {
    category_name: categoryName,
    category_id: categoryId ?? null,
    restaurant_slug: restaurantSlug ?? null,
  })
}

/**
 * Tracks language switching between EN and KM.
 */
export function trackLanguageSwitched(
  language: string,
  previousLanguage?: string,
  context?: Record<string, any>
) {
  trackEvent('language_switched', {
    language,
    previous_language: previousLanguage ?? null,
    ...context,
  })
}
