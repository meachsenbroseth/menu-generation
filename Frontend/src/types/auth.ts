export interface User {
  id: string
  email: string
  name: string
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
