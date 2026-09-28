import client from './client'

export interface PublicPlan {
  id: string
  name: string
  price: number
  billingInterval: string
  description: string | null
  maxMenuItems: number
  maxBannerSlides: number
  hasInvoicing: boolean
  features: string[]
  isPopular: boolean
}

export async function fetchPublicPlans(): Promise<PublicPlan[]> {
  const { data } = await client.get<PublicPlan[]>('/plans')
  return data
}
