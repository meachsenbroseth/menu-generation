import client from './client'

export type UploadFolder = 'menu-items' | 'logos' | 'avatars' | 'banners'

export interface UploadImageResponse {
  url: string
  publicId: string
}

export async function uploadImage(
  file: File,
  folder: UploadFolder,
): Promise<UploadImageResponse> {
  const formData = new FormData()
  formData.append('image', file)
  formData.append('folder', folder)

  // Do not set Content-Type header manually; let the browser set multipart/form-data with boundary
  const { data } = await client.post<UploadImageResponse>('/upload/image', formData)
  return data
}

export async function deleteImage(publicId: string): Promise<{ success: boolean; result: string }> {
  const { data } = await client.delete<{ success: boolean; result: string }>('/upload/image', {
    params: { publicId },
  })
  return data
}
