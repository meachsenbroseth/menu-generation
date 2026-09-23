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
  status: 'PENDING' | 'AWAITING_PAYMENT' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED'
  note?: string | null
  paymentMethod?: string | null
  paymentStatus?: string | null
  tranId?: string | null
  amount?: number | null
  currency?: string | null
  qrString?: string | null
  qrImage?: string | null
  abapayDeeplink?: string | null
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

export interface InitiatePaidUpgradeResponse {
  requestId: string
  tranId: string
  requestedPlanId: string
  requestedPlanName: string
  amount: number
  currency: string
  qrString: string
  qrImage: string
  abapayDeeplink: string
  status: string
  expiresInMinutes: number
}

export interface VerifyUpgradePaymentResponse {
  success: boolean
  upgraded: boolean
  status: string
  planName?: string
  message: string
}
