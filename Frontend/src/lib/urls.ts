export const APP_URL = import.meta.env.VITE_APP_URL || 'http://localhost:5173'

export function getPublicMenuUrl(slug: string): string {
  return `${APP_URL}/m/${slug}`
}
