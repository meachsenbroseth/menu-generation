/**
 * Centralized company contact & social configuration for MenuGen Pro platform.
 * These are platform-level company contacts (distinct from individual restaurant/tenant settings).
 */

export interface CompanySocialLinks {
  telegram: string
  telegramHandle: string
  facebook: string
  instagram: string
  line: string
  tiktok: string
  googleMaps: string
}

export interface CompanyContactConfig {
  name: string
  email: string
  phone: string
  address: string
  supportHours: string
  supportHoursKh: string
  social: CompanySocialLinks
}

const env = import.meta.env

export const companyContact: CompanyContactConfig = {
  name: env.VITE_COMPANY_NAME || env.VITE_APP_NAME || 'MenuGen Pro',
  email: env.VITE_CONTACT_EMAIL || env.VITE_COMPANY_EMAIL || 'support@menugenpro.com',
  phone: env.VITE_CONTACT_PHONE || env.VITE_COMPANY_PHONE || '+855 23 999 888',
  address: env.VITE_CONTACT_ADDRESS || env.VITE_COMPANY_ADDRESS || 'Phnom Penh, Cambodia 🇰🇭',
  supportHours: env.VITE_CONTACT_SUPPORT_HOURS || env.VITE_COMPANY_SUPPORT_HOURS || 'Mon – Sat: 8:00 AM – 6:00 PM',
  supportHoursKh: env.VITE_CONTACT_SUPPORT_HOURS_KH || env.VITE_COMPANY_SUPPORT_HOURS_KH || 'ច័ន្ទ – សៅរ៍៖ ៨:០០ ព្រឹក – ៦:០០ ល្ងាច',
  social: {
    telegram: env.VITE_SOCIAL_TELEGRAM || env.VITE_COMPANY_TELEGRAM || 'https://t.me/menugenpro',
    telegramHandle: env.VITE_SOCIAL_TELEGRAM_HANDLE || env.VITE_COMPANY_TELEGRAM_HANDLE || '@menugenpro',
    facebook: env.VITE_SOCIAL_FACEBOOK || env.VITE_COMPANY_FACEBOOK || 'https://facebook.com/menugenpro',
    instagram: env.VITE_SOCIAL_INSTAGRAM || env.VITE_COMPANY_INSTAGRAM || 'https://instagram.com/menugenpro',
    line: env.VITE_SOCIAL_LINE || env.VITE_COMPANY_LINE || '',
    tiktok: env.VITE_SOCIAL_TIKTOK || env.VITE_COMPANY_TIKTOK || '',
    googleMaps: env.VITE_SOCIAL_GOOGLE_MAPS || env.VITE_COMPANY_GOOGLE_MAPS || 'https://maps.google.com/?q=Phnom+Penh+Cambodia',
  },
}
