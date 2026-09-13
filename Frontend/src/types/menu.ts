export interface MenuItem {
  id: string
  name: string
  description?: string | null
  priceUsd: number
  priceKhr: number
  imageUrl?: string | null
  image: string
  isAvailable: boolean
  sortOrder: number
  categoryId: string
  category: string
  tags?: string[]
  restaurantId?: string
  createdAt?: string
  updatedAt?: string
}

export interface Category {
  id: string
  name: string
  sortOrder: number
  restaurantId?: string
  items: MenuItem[]
  createdAt?: string
  updatedAt?: string
}

export interface CreateCategoryPayload {
  name: string
  sortOrder?: number
}

export interface UpdateCategoryPayload {
  name?: string
  sortOrder?: number
}

export interface CreateMenuItemPayload {
  name: string
  description?: string
  priceUsd?: number
  priceKhr?: number
  categoryId?: string
  category?: string
  imageUrl?: string | null
  image?: string
  isAvailable?: boolean
  sortOrder?: number
}

export interface UpdateMenuItemPayload {
  name?: string
  description?: string
  priceUsd?: number
  priceKhr?: number
  categoryId?: string
  category?: string
  imageUrl?: string | null
  image?: string
  isAvailable?: boolean
  sortOrder?: number
}
