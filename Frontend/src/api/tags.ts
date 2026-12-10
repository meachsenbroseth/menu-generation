import client from './client'
import type { CreateTagPayload, Tag, UpdateTagPayload } from '@/types/menu'

export async function fetchTags(): Promise<Tag[]> {
  const { data } = await client.get<Tag[]>('/tags')
  return (Array.isArray(data) ? data : []).map((tag) => ({
    ...tag,
    nameKm: tag.nameKm ?? null,
    color: tag.color ?? null,
    itemCount: tag.itemCount ?? 0,
  }))
}

export async function createTag(payload: CreateTagPayload): Promise<Tag> {
  const { data } = await client.post<Tag>('/tags', payload)
  return {
    ...data,
    nameKm: data.nameKm ?? null,
    color: data.color ?? null,
    itemCount: data.itemCount ?? 0,
  }
}

export async function updateTag(id: string, payload: UpdateTagPayload): Promise<Tag> {
  const { data } = await client.patch<Tag>(`/tags/${id}`, payload)
  return {
    ...data,
    nameKm: data.nameKm ?? null,
    color: data.color ?? null,
    itemCount: data.itemCount ?? 0,
  }
}

export async function deleteTag(id: string): Promise<void> {
  await client.delete(`/tags/${id}`)
}
