export interface PlanTier {
  id: string
  name: string
  price: number
  billingInterval: string
  description?: string | null
  maxMenuItems: number
  maxBannerSlides: number
  isActive: boolean
  hasInvoicing: boolean
}

export interface CurrentPlanInfo {
  id: string
  name: string
  price: number
  billingInterval?: string
  description?: string | null
  maxMenuItems: number
  maxBannerSlides: number
  hasInvoicing: boolean
}

export interface PlanUsage {
  menuItemCount: number
  maxMenuItems: number
  bannerSlideCount: number
  maxBannerSlides: number
}

export interface PendingUpgradeRequest {
  id: string
  requestedPlanId: string
  requestedPlanName: string
  requestedPlanPrice: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  note?: string | null
  createdAt: string
}

export interface BillingInfoResponse {
  currentPlan: CurrentPlanInfo
  usage: PlanUsage
  plans: PlanTier[]
  pendingRequest: PendingUpgradeRequest | null
}

export interface CreateUpgradeRequestPayload {
  requestedPlanId: string
  note?: string
}

export interface UpgradeRequestSuccessResponse {
  id: string
  requestedPlanId: string
  requestedPlanName: string
  requestedPlanPrice: number
  status: string
  note?: string | null
  createdAt: string
  message: string
}
