import client from './client'
import type { User } from '@/types/auth'

export interface UpdateProfileDto {
  name?: string
  email?: string
  phone?: string
  restaurantName?: string
}

export interface UpdatePasswordDto {
  currentPassword: string
  newPassword: string
}

export async function updateProfile(dto: UpdateProfileDto): Promise<{ user: User }> {
  const { data } = await client.patch<{ user: User }>('/account/profile', dto)
  return data
}

export async function updatePassword(dto: UpdatePasswordDto): Promise<{ message: string }> {
  const { data } = await client.patch<{ message: string }>('/account/password', dto)
  return data
}
