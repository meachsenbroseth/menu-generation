export interface BannerSlide {
  id: string;
  restaurantId?: string;
  imageUrl: string;
  imagePublicId?: string | null;
  title?: string | null;
  subtitle?: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBannerPayload {
  imageUrl: string;
  imagePublicId?: string | null;
  title?: string | null;
  subtitle?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface UpdateBannerPayload {
  imageUrl?: string;
  imagePublicId?: string | null;
  title?: string | null;
  subtitle?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface ReorderBannersPayload {
  ids: string[];
}
