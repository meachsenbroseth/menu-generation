import client from './client'
import type { User } from '@/types/auth'
import type { AccountData, AccountRestaurantData } from '@/types/account'

export interface UpdateProfileDto {
  name?: string
  email?: string
  phone?: string
  avatar?: string
  restaurantName?: string
}

export interface UpdateSettingsDto {
  restaurantName?: string
  restaurantSlug?: string
  slug?: string
  phone?: string
  address?: string
  logoUrl?: string
  defaultCurrency?: string
  currency?: string
  defaultLanguage?: string
  language?: string
  roundingMode?: string
  taxId?: string
  invoicePrefix?: string
  menuTemplate?: string
  facebookUrl?: string
  telegramUrl?: string
  instagramUrl?: string
  lineUrl?: string
  tiktokUrl?: string
  googleMapsUrl?: string
  phoneNumbers?: string
}

export interface UpdatePasswordDto {
  currentPassword: string
  newPassword: string
}

export interface SlugAvailabilityResponse {
  available: boolean
  reason?: string
}

export async function fetchAccount(): Promise<AccountData> {
  const { data } = await client.get<AccountData>('/account')
  return data
}

export async function checkSlugAvailability(
  slug: string,
): Promise<SlugAvailabilityResponse> {
  const { data } = await client.get<SlugAvailabilityResponse>(
    '/account/settings/slug-availability',
    { params: { slug } },
  )
  return data
}

export async function updateProfile(dto: UpdateProfileDto): Promise<{ user: User }> {
  const { data } = await client.patch<{ user: User }>('/account/profile', dto)
  return data
}

export async function updateSettings(
  dto: UpdateSettingsDto,
): Promise<{ restaurant: AccountRestaurantData }> {
  const { data } = await client.patch<{ restaurant: AccountRestaurantData }>(
    '/account/settings',
    dto,
  )
  return data
}

export async function updatePassword(dto: UpdatePasswordDto): Promise<{ message: string }> {
  const { data } = await client.patch<{ message: string }>('/account/password', dto)
  return data
}

export async function deleteAccount(): Promise<{ message: string }> {
  const { data } = await client.delete<{ message: string }>('/account')
  return data
}
