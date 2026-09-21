import client from './client'
import type {
  AdminSummary,
  AdminUserDetail,
  AdminUserListItem,
  AdminUsersQuery,
  CreatePlanPayload,
  CreateUserPayload,
  PaginatedUsersResponse,
  Plan,
  UpdatePlanPayload,
  UpdateRolePayload,
  UpdateUserPayload,
} from '@/types/admin'
import type { UserRole, UserStatus } from '@/types/auth'

export async function fetchAdminSummary(): Promise<AdminSummary> {
  const { data } = await client.get<AdminSummary>('/admin/summary')
  return data
}

export async function fetchAdminPlans(): Promise<Plan[]> {
  const { data } = await client.get<Plan[]>('/admin/plans')
  return data
}

export async function createAdminPlan(payload: CreatePlanPayload): Promise<Plan> {
  const { data } = await client.post<Plan>('/admin/plans', payload)
  return data
}

export async function updateAdminPlan(id: string, payload: UpdatePlanPayload): Promise<Plan> {
  const { data } = await client.patch<Plan>(`/admin/plans/${id}`, payload)
  return data
}

export async function deleteAdminPlan(id: string): Promise<{ success: boolean; message: string }> {
  const { data } = await client.delete<{ success: boolean; message: string }>(`/admin/plans/${id}`)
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

export async function createAdminUser(
  payload: CreateUserPayload,
): Promise<AdminUserListItem> {
  const { data } = await client.post<AdminUserListItem>('/admin/users', payload)
  return data
}

export async function updateAdminUserRole(
  id: string,
  role: UserRole,
): Promise<{ id: string; role: UserRole }> {
  const payload: UpdateRolePayload = { role }
  const { data } = await client.patch<{ id: string; role: UserRole }>(
    `/admin/users/${id}/role`,
    payload,
  )
  return data
}

export async function updateAdminUser(
  id: string,
  payload: UpdateUserPayload,
): Promise<AdminUserDetail> {
  const { data } = await client.patch<AdminUserDetail>(`/admin/users/${id}`, payload)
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

export async function fetchAdminUpgradeRequests(
  status?: string,
): Promise<import('@/types/admin').AdminUpgradeRequest[]> {
  const { data } = await client.get<import('@/types/admin').AdminUpgradeRequest[]>(
    '/admin/upgrade-requests',
    { params: { status } },
  )
  return data
}

export async function approveAdminUpgradeRequest(
  id: string,
): Promise<{ success: boolean; message: string }> {
  const { data } = await client.patch<{ success: boolean; message: string }>(
    `/admin/upgrade-requests/${id}/approve`,
  )
  return data
}

export async function rejectAdminUpgradeRequest(
  id: string,
  note?: string,
): Promise<{ success: boolean; message: string }> {
  const { data } = await client.patch<{ success: boolean; message: string }>(
    `/admin/upgrade-requests/${id}/reject`,
    { note },
  )
  return data
}

