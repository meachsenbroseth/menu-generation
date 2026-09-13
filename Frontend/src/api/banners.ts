import client from './client'
import type {
  BannerSlide,
  CreateBannerPayload,
  UpdateBannerPayload,
} from '@/types/banner'

export async function fetchBanners(): Promise<BannerSlide[]> {
  const { data } = await client.get<BannerSlide[]>('/banners')
  return data
}

export async function createBanner(payload: CreateBannerPayload): Promise<BannerSlide> {
  const { data } = await client.post<BannerSlide>('/banners', payload)
  return data
}

export async function updateBanner(
  id: string,
  payload: UpdateBannerPayload,
): Promise<BannerSlide> {
  const { data } = await client.patch<BannerSlide>(`/banners/${id}`, payload)
  return data
}

export async function reorderBanners(ids: string[]): Promise<BannerSlide[]> {
  const { data } = await client.patch<BannerSlide[]>('/banners/reorder', { ids })
  return data
}

export async function deleteBanner(id: string): Promise<void> {
  await client.delete(`/banners/${id}`)
}
