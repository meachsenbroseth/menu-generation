import client from './client'
import type { User } from '@/types/auth'

export interface AuthResponse {
  user: User
}

export async function register(
  email: string,
  password: string,
  name: string,
  restaurantName: string,
): Promise<AuthResponse> {
  const res = await client.post<AuthResponse>('/auth/register', {
    email,
    password,
    name,
    restaurantName,
  })
  return res.data
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await client.post<AuthResponse>('/auth/login', { email, password })
  return res.data
}

export async function logout(): Promise<void> {
  await client.post('/auth/logout')
}

export async function me(): Promise<AuthResponse> {
  const res = await client.get<AuthResponse>('/auth/me')
  return res.data
}

export async function forgotPassword(email: string): Promise<{ ok: boolean }> {
  const res = await client.post<{ ok: boolean }>('/auth/forgot-password', { email })
  return res.data
}

export async function resetPassword(
  token: string,
  password: string,
): Promise<{ ok: boolean }> {
  const res = await client.post<{ ok: boolean }>('/auth/reset-password', { token, password })
  return res.data
}
