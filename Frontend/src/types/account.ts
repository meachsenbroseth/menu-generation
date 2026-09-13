export interface AccountUserData {
  id: string
  name: string
  email: string
  phone: string
  avatar: string
  restaurantId: string | null
  restaurantName: string | null
  restaurantSlug: string | null
}

export interface AccountRestaurantData {
  id: string
  name: string
  slug: string
  address: string
  logoUrl: string
  defaultCurrency: 'KHR' | 'USD' | string
  vatRate: number
  defaultLanguage: 'bilingual' | 'en' | 'km' | string
  roundingMode: 'none' | '100' | '500' | string
  taxId: string
  invoicePrefix: string
  menuTemplate?: 'classic' | 'card-grid' | 'modern' | 'minimal' | string
}

export interface AccountData {
  user: AccountUserData
  restaurant: AccountRestaurantData | null
  name: string
  email: string
  phone: string
  avatar: string
  restaurantName: string
  restaurantSlug: string
  address: string
  logoUrl: string
  defaultCurrency: 'KHR' | 'USD' | string
  vatRate: number
  defaultLanguage: 'bilingual' | 'en' | 'km' | string
  roundingMode: 'none' | '100' | '500' | string
  taxId: string
  invoicePrefix: string
  menuTemplate?: 'classic' | 'card-grid' | 'modern' | 'minimal' | string
}
