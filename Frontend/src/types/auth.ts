export type UserRole = 'USER' | 'ADMIN'
export type UserStatus = 'ACTIVE' | 'SUSPENDED'

export interface User {
  id: string
  email: string
  name: string
  role: UserRole
  status: UserStatus
  plan?: string
  planPrice?: number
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
