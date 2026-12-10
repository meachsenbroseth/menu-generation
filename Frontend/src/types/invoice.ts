export interface InvoiceCatalogItem {
  id: string
  name: string
  description?: string
  priceUsd: number
  priceKhr: number
  imageUrl?: string | null
  image: string
  isAvailable: boolean
  inStock: boolean
  sortOrder: number
  categoryId: string
  category: string
  restaurantId?: string
}

export interface InvoiceCatalogCategory {
  id: string
  name: string
  sortOrder: number
  restaurantId?: string
  items: InvoiceCatalogItem[]
}

export interface InvoiceCatalogResponse {
  categories: InvoiceCatalogCategory[]
  items: InvoiceCatalogItem[]
}

export interface CreateInvoiceItemPayload {
  menuItemId: string
  quantity: number
}

export interface CreateInvoicePayload {
  items: CreateInvoiceItemPayload[]
  paymentMethod: 'khqr' | 'cash' | 'card' | string
  tableNumber?: string
  serverName?: string
}

export interface InvoiceItemRecord {
  id: string
  invoiceId?: string
  menuItemId?: string | null
  name: string
  nameSnapshot: string
  priceUsd: number
  priceUsdSnapshot?: number
  priceKhr: number
  quantity: number
  qty: number
  lineTotalUsd: number
  lineTotalKhr: number
  image?: string
  category?: string
}

export interface InvoiceRecord {
  id: string
  invoiceNumber: string
  invoiceNo: string
  restaurantId: string
  restaurantNameSnapshot?: string | null
  restaurantAddressSnapshot?: string | null
  restaurantPhoneSnapshot?: string | null
  restaurantTaxIdSnapshot?: string | null
  subtotalUsd: number
  taxUsd?: number
  totalUsd: number
  subtotalKhr: number
  taxKhr?: number
  totalKhr: number
  payableTotal: number
  roundingAdjustment: number
  paymentMethod: string
  status: string
  tableNumber?: string
  serverName?: string
  createdAt: string
  date: string
  items: InvoiceItemRecord[]
  lineItems: InvoiceItemRecord[]
}
