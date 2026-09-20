import client from './client'
import type {
  Category,
  MenuItem,
  CreateCategoryPayload,
  UpdateCategoryPayload,
  CreateMenuItemPayload,
  UpdateMenuItemPayload,
} from '@/types/menu'

export interface PublicBannerSlide {
  id: string
  imageUrl: string
  title?: string
  subtitle?: string
  sortOrder: number
}

export interface PublicRestaurant {
  name: string
  slug: string
  address: string
  phone: string
  logoUrl: string | null
  defaultCurrency: string
  defaultLanguage: string
  menuTemplate?: string
  phoneNumbers?: string
  facebookUrl?: string
  telegramUrl?: string
  instagramUrl?: string
  lineUrl?: string
  tiktokUrl?: string
  googleMapsUrl?: string
}

export interface PublicMenuResponse {
  restaurant: PublicRestaurant
  banners?: PublicBannerSlide[]
  categories: Category[]
}

function normalizeMenuItem(item: any): MenuItem {
  const priceUsd = Number(item.priceUsd ?? 0)
  const priceKhr = item.priceKhr ?? Math.round(priceUsd * 4000)
  return {
    ...item,
    priceUsd,
    priceKhr,
    imageUrl: item.imageUrl ?? null,
    image: item.image ?? item.imageUrl ?? '',
    categoryId: item.categoryId ?? item.category ?? '',
    category: item.category ?? item.categoryId ?? '',
    isAvailable: item.isAvailable ?? true,
    sortOrder: item.sortOrder ?? 0,
  }
}

function normalizeCategory(cat: any): Category {
  return {
    ...cat,
    sortOrder: cat.sortOrder ?? 0,
    items: Array.isArray(cat.items) ? cat.items.map(normalizeMenuItem) : [],
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await client.get<Category[]>('/menu/categories')
  return data.map(normalizeCategory)
}

export async function createCategory(payload: CreateCategoryPayload): Promise<Category> {
  const { data } = await client.post<Category>('/menu/categories', payload)
  return normalizeCategory(data)
}

export async function updateCategory(
  id: string,
  payload: UpdateCategoryPayload,
): Promise<Category> {
  const { data } = await client.patch<Category>(`/menu/categories/${id}`, payload)
  return normalizeCategory(data)
}

export async function deleteCategory(id: string): Promise<void> {
  await client.delete(`/menu/categories/${id}`)
}

export async function createMenuItem(payload: CreateMenuItemPayload): Promise<MenuItem> {
  const categoryId = payload.categoryId ?? payload.category
  const imageUrl = payload.imageUrl ?? payload.image
  const priceUsd =
    payload.priceUsd !== undefined
      ? payload.priceUsd
      : payload.priceKhr !== undefined
        ? Number((payload.priceKhr / 4000).toFixed(2))
        : 0

  const body = {
    name: payload.name,
    description: payload.description,
    priceUsd,
    categoryId,
    imageUrl,
    isAvailable: payload.isAvailable,
    sortOrder: payload.sortOrder,
  }

  const { data } = await client.post<MenuItem>('/menu/items', body)
  return normalizeMenuItem(data)
}

export async function updateMenuItem(
  id: string,
  payload: UpdateMenuItemPayload,
): Promise<MenuItem> {
  const categoryId = payload.categoryId ?? payload.category
  const imageUrl = payload.imageUrl ?? payload.image
  let priceUsd = payload.priceUsd
  if (priceUsd === undefined && payload.priceKhr !== undefined) {
    priceUsd = Number((payload.priceKhr / 4000).toFixed(2))
  }

  const body: Record<string, any> = {}
  if (payload.name !== undefined) body.name = payload.name
  if (payload.description !== undefined) body.description = payload.description
  if (priceUsd !== undefined) body.priceUsd = priceUsd
  if (categoryId !== undefined) body.categoryId = categoryId
  if (imageUrl !== undefined) body.imageUrl = imageUrl
  if (payload.isAvailable !== undefined) body.isAvailable = payload.isAvailable
  if (payload.sortOrder !== undefined) body.sortOrder = payload.sortOrder

  const { data } = await client.patch<MenuItem>(`/menu/items/${id}`, body)
  return normalizeMenuItem(data)
}

export async function deleteMenuItem(id: string): Promise<void> {
  await client.delete(`/menu/items/${id}`)
}

export async function fetchPublicMenu(slug: string): Promise<PublicMenuResponse> {
  const { data } = await client.get<PublicMenuResponse>(`/menu/public/${slug}`)
  return {
    restaurant: data.restaurant,
    banners: Array.isArray(data.banners) ? data.banners : [],
    categories: Array.isArray(data.categories) ? data.categories.map(normalizeCategory) : [],
  }
}
