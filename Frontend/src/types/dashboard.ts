export interface DayRevenue {
  date: string
  label: string
  totalUsd: number
  totalKhr: number
}

export interface TopSellingItem {
  id: string
  name: string
  quantitySold: number
  totalRevenueUsd: number
  categoryName: string
  imageUrl: string
}

export interface RecentInvoiceItem {
  id: string
  name: string
  quantity: number
  priceUsd: number
  priceKhr: number
  lineTotalUsd: number
  lineTotalKhr: number
}

export interface RecentInvoice {
  id: string
  invoiceNumber: string
  invoiceNo?: string
  totalUsd: number
  totalKhr: number
  payableTotal?: number
  subtotalUsd?: number
  subtotalKhr?: number
  paymentMethod: string
  status: string
  tableNumber?: string
  serverName?: string
  createdAt: string
  date?: string
  items?: RecentInvoiceItem[]
  lineItems?: RecentInvoiceItem[]
}

export interface DashboardSummary {
  todayRevenueUsd: number
  todayRevenueKhr: number
  todayInvoiceCount: number
  last7DaysRevenue: DayRevenue[]
  topItems: TopSellingItem[]
  totalMenuItems: number
  totalCategories: number
  recentInvoices: RecentInvoice[]
}
