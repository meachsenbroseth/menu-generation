export interface AccountUserData {
  id: string
  name: string
  email: string
  phone: string
  avatar: string
  plan?: string
  planPrice?: number
  maxMenuItems?: number
  maxBannerSlides?: number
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
  defaultLanguage: 'bilingual' | 'en' | 'km' | string
  roundingMode: 'none' | '100' | '500' | string
  taxId: string
  invoicePrefix: string
  menuTemplate?: 'classic' | 'card-grid' | 'modern' | 'minimal' | string
  facebookUrl?: string
  telegramUrl?: string
  instagramUrl?: string
  lineUrl?: string
  tiktokUrl?: string
  googleMapsUrl?: string
  phoneNumbers?: string
}

export interface AccountPlanData {
  id: string
  name: string
  price: number
  maxMenuItems: number
  maxBannerSlides: number
}

export interface AccountData {
  user: AccountUserData
  restaurant: AccountRestaurantData | null
  plan?: AccountPlanData
  name: string
  email: string
  phone: string
  avatar: string
  restaurantName: string
  restaurantSlug: string
  address: string
  logoUrl: string
  defaultCurrency: 'KHR' | 'USD' | string
  defaultLanguage: 'bilingual' | 'en' | 'km' | string
  roundingMode: 'none' | '100' | '500' | string
  taxId: string
  invoicePrefix: string
  menuTemplate?: 'classic' | 'card-grid' | 'modern' | 'minimal' | string
  facebookUrl?: string
  telegramUrl?: string
  instagramUrl?: string
  lineUrl?: string
  tiktokUrl?: string
  googleMapsUrl?: string
  phoneNumbers?: string
}
