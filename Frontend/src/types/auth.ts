export type UserRole = 'USER' | 'ADMIN'
export type UserStatus = 'ACTIVE' | 'SUSPENDED'

export interface UserPlan {
  id: string
  name: string
  price: number
  maxMenuItems: number
  maxBannerSlides: number
  hasInvoicing: boolean
}

export interface User {
  id: string
  email: string
  name: string
  role: UserRole
  status: UserStatus
  plan?: UserPlan | null
  planPrice?: number
  maxMenuItems?: number | null
  maxBannerSlides?: number | null
  hasInvoicing?: boolean
  restaurantId: string | null
  // Included in /auth/me so views can seed forms without a second API call
  restaurantName: string | null
  restaurantSlug: string | null
}

export interface Restaurant {
  id: string
  name: string
  slug: string
  ownerId: string
}
