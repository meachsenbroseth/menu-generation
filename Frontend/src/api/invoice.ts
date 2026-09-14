import client from './client'
import type {
  InvoiceCatalogResponse,
  CreateInvoicePayload,
  InvoiceRecord,
} from '@/types/invoice'

export async function fetchCatalog(): Promise<InvoiceCatalogResponse> {
  const { data } = await client.get<InvoiceCatalogResponse>('/invoice/catalog')
  return data
}

export async function createInvoice(payload: CreateInvoicePayload): Promise<InvoiceRecord> {
  const { data } = await client.post<InvoiceRecord>('/invoice', payload)
  return data
}

export async function fetchInvoices(): Promise<InvoiceRecord[]> {
  const { data } = await client.get<InvoiceRecord[]>('/invoice')
  return data
}

export async function fetchInvoice(id: string): Promise<InvoiceRecord> {
  const { data } = await client.get<InvoiceRecord>(`/invoice/${id}`)
  return data
}
