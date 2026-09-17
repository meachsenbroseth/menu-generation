import client from './client'
import type {
  AdminSummary,
  AdminUserDetail,
  AdminUsersQuery,
  PaginatedUsersResponse,
  Plan,
} from '@/types/admin'
import type { UserStatus } from '@/types/auth'

export async function fetchAdminSummary(): Promise<AdminSummary> {
  const { data } = await client.get<AdminSummary>('/admin/summary')
  return data
}

export async function fetchAdminPlans(): Promise<Plan[]> {
  const { data } = await client.get<Plan[]>('/admin/plans')
  return data
}

export async function fetchAdminUsers(
  params?: AdminUsersQuery,
): Promise<PaginatedUsersResponse> {
  const { data } = await client.get<PaginatedUsersResponse>('/admin/users', {
    params,
  })
  return data
}

export async function fetchAdminUser(id: string): Promise<AdminUserDetail> {
  const { data } = await client.get<AdminUserDetail>(`/admin/users/${id}`)
  return data
}

export async function updateUserPlan(
  id: string,
  payload: { planId?: string; planName?: string },
): Promise<{ id: string; plan: { id: string; name: string; price: number } }> {
  const { data } = await client.patch(`/admin/users/${id}/plan`, payload)
  return data
}

export async function updateUserStatus(
  id: string,
  status: UserStatus,
): Promise<{ id: string; status: UserStatus }> {
  const { data } = await client.patch(`/admin/users/${id}/status`, { status })
  return data
}

export async function deleteAdminUser(id: string): Promise<{ message: string }> {
  const { data } = await client.delete<{ message: string }>(`/admin/users/${id}`)
  return data
}
