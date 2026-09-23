import client from './client'
import type {
  BillingInfoResponse,
  CreateUpgradeRequestPayload,
  PendingUpgradeRequest,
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

export async function fetchUpgradeRequestById(
  id: string,
): Promise<PendingUpgradeRequest> {
  const { data } = await client.get<PendingUpgradeRequest>(
    `/upgrade-requests/${id}`,
  )
  return data
}

export async function cancelUpgradeRequest(
  id: string,
): Promise<{ success: boolean; message: string }> {
  const { data } = await client.patch<{ success: boolean; message: string }>(
    `/upgrade-requests/${id}/cancel`,
  )
  return data
}

export async function initiatePaidUpgrade(
  requestedPlanId: string,
): Promise<import('@/types/upgrade').InitiatePaidUpgradeResponse> {
  const { data } = await client.post<import('@/types/upgrade').InitiatePaidUpgradeResponse>(
    '/upgrade-requests/pay',
    { requestedPlanId, planId: requestedPlanId },
  )
  return data
}

export async function verifyUpgradePayment(
  requestId: string,
): Promise<import('@/types/upgrade').VerifyUpgradePaymentResponse> {
  const { data } = await client.post<import('@/types/upgrade').VerifyUpgradePaymentResponse>(
    `/upgrade-requests/${requestId}/verify-payment`,
  )
  return data
}

