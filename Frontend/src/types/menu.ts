export interface Tag {
  id: string
  name: string
  nameKm?: string | null
  color?: string | null
  itemCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface MenuItem {
  id: string
  name: string
  description?: string | null
  priceUsd: number
  priceKhr: number
  imageUrl?: string | null
  image: string
  isAvailable: boolean
  inStock: boolean
  sortOrder: number
  categoryId: string
  category: string
  tags?: Tag[]
  restaurantId?: string
  createdAt?: string
  updatedAt?: string
}

export interface Category {
  id: string
  name: string
  nameKm?: string | null
  sortOrder: number
  restaurantId?: string
  items: MenuItem[]
  createdAt?: string
  updatedAt?: string
}

export interface CreateCategoryPayload {
  name: string
  nameKm?: string | null
  sortOrder?: number
}

export interface UpdateCategoryPayload {
  name?: string
  nameKm?: string | null
  sortOrder?: number
}

export interface CreateTagPayload {
  name: string
  nameKm?: string | null
  color?: string | null
}

export interface UpdateTagPayload {
  name?: string
  nameKm?: string | null
  color?: string | null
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
  inStock?: boolean
  sortOrder?: number
  tagIds?: string[]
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
  inStock?: boolean
  sortOrder?: number
  tagIds?: string[]
}
