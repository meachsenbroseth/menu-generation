import type { UserRole, UserStatus } from './auth'

export interface Plan {
  id: string
  name: string
  price: number
  billingInterval: string
  description?: string | null
  maxMenuItems: number
  maxBannerSlides: number
  isActive: boolean
  hasInvoicing: boolean
  userCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface CreatePlanPayload {
  name: string
  price: number
  billingInterval?: string
  description?: string
  maxMenuItems?: number
  maxBannerSlides?: number
  isActive?: boolean
  hasInvoicing?: boolean
}

export interface UpdatePlanPayload {
  name?: string
  price?: number
  billingInterval?: string
  description?: string
  maxMenuItems?: number
  maxBannerSlides?: number
  isActive?: boolean
  hasInvoicing?: boolean
}

export interface PlanBreakdown {
  id: string
  name: string
  price: number
  count: number
}

export interface AdminSummary {
  totalUsers: number
  newSignupsThisWeek: number
  activeUsers: number
  suspendedUsers: number
  totalRestaurants: number
  totalInvoices: number
  plansBreakdown: PlanBreakdown[]
  pendingUpgradeRequests?: number
}

export interface AdminUserListItem {
  id: string
  name: string
  email: string
  role: UserRole
  status: UserStatus
  phone: string | null
  avatar: string | null
  createdAt: string
  updatedAt: string
  plan: {
    id: string
    name: string
    price: number
  }
  restaurant: {
    id: string
    name: string
    slug: string
  } | null
  pendingUpgrade?: {
    id: string
    requestedPlan: {
      id: string
      name: string
      price: number
    }
    createdAt: string
  } | null
}

export interface AdminUpgradeRequest {
  id: string
  status: 'PENDING' | 'AWAITING_PAYMENT' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  note?: string | null
  paymentMethod?: string | null
  paymentStatus?: string | null
  tranId?: string | null
  amount?: number | null
  paidAt?: string | null
  createdAt: string
  updatedAt: string
  user: {
    id: string
    name: string
    email: string
    phone: string | null
    avatar: string | null
    status: UserStatus
    currentPlan: {
      id: string
      name: string
      price: number
    }
  }
  restaurant: {
    id: string
    name: string
    slug: string
  } | null
  requestedPlan: {
    id: string
    name: string
    price: number
    billingInterval: string
    maxMenuItems: number
    maxBannerSlides: number
    hasInvoicing?: boolean
  }
}

export interface AdminInvoiceSnapshot {
  id: string
  invoiceNumber: string
  totalUsd: number | string
  totalKhr: number
  paymentMethod: string
  status: string
  createdAt: string
}

export interface AdminUserDetail {
  id: string
  name: string
  email: string
  role: UserRole
  status: UserStatus
  phone: string | null
  avatar: string | null
  createdAt: string
  updatedAt: string
  plan: {
    id: string
    name: string
    price: number
    description?: string | null
  }
  restaurant: {
    id: string
    name: string
    slug: string
    address: string | null
    logoUrl: string | null
    defaultCurrency: string
    defaultLanguage: string
    roundingMode: string
    invoicePrefix: string
    createdAt: string
    _count: {
      categories: number
      menuItems: number
      invoices: number
    }
    invoices: AdminInvoiceSnapshot[]
  } | null
}

export interface AdminUsersQuery {
  page?: number
  limit?: number
  search?: string
  plan?: string
  status?: string
  role?: string
}

export interface CreateUserPayload {
  name: string
  email: string
  password: string
  role?: UserRole
  restaurantName?: string
}

export interface UpdateRolePayload {
  role: UserRole
}

export interface UpdateUserPayload {
  name?: string
  email?: string
  phone?: string
}

export interface PaginatedUsersResponse {
  users: AdminUserListItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

