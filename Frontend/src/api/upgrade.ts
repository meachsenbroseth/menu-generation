import client from './client'
import type {
  BillingInfoResponse,
  CreateUpgradeRequestPayload,
  UpgradeRequestSuccessResponse,
} from '@/types/upgrade'

export async function fetchBillingPlans(): Promise<BillingInfoResponse> {
  const { data } = await client.get<BillingInfoResponse>('/billing/plans')
  return data
}

export async function createUpgradeRequest(
  payload: CreateUpgradeRequestPayload,
): Promise<UpgradeRequestSuccessResponse> {
  const { data } = await client.post<UpgradeRequestSuccessResponse>(
    '/upgrade-requests',
    payload,
  )
  return data
}

export async function fetchMyUpgradeStatus(): Promise<{
  pendingRequest: BillingInfoResponse['pendingRequest']
}> {
  const { data } = await client.get<{
    pendingRequest: BillingInfoResponse['pendingRequest']
  }>('/upgrade-requests/my-status')
  return data
}

export async function cancelUpgradeRequest(
  id: string,
): Promise<{ success: boolean; message: string }> {
  const { data } = await client.delete<{ success: boolean; message: string }>(
    `/upgrade-requests/${id}`,
  )
  return data
}
