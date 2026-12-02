import { apiRequest, API_CONFIG } from '@/lib/api';

export interface MissionPhoto {
  id: string;
  _id?: string;
  image: string;
  location: string;
  coordinates: string;
  altitude: string;
  date: string;
  camera: string;
  heading: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateMissionPhotoData {
  image: string;
  location: string;
  coordinates: string;
  altitude: string;
  date: string;
  camera: string;
  heading: string;
}

export interface UpdateMissionPhotoData {
  image?: string;
  location?: string;
  coordinates?: string;
  altitude?: string;
  date?: string;
  camera?: string;
  heading?: string;
}

export const galleryApi = {
  // Get all mission photos (public read)
  getAll: async () => {
    const photos = await apiRequest<MissionPhoto[]>(API_CONFIG.PUBLIC_ENDPOINTS.GALLERY);
    return photos.map(photo => ({ ...photo, id: photo._id || photo.id }));
  },

  // Get single mission photo (public read)
  getById: async (id: string) => {
    const photo = await apiRequest<MissionPhoto>(`${API_CONFIG.PUBLIC_ENDPOINTS.GALLERY}/${encodeURIComponent(id)}`);
    return { ...photo, id: photo._id || photo.id };
  },

  // Create new mission photo (authenticated admin proxy)
  create: (data: CreateMissionPhotoData) =>
    apiRequest<MissionPhoto>(API_CONFIG.ENDPOINTS.GALLERY, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Update mission photo (authenticated admin proxy)
  update: (id: string, data: UpdateMissionPhotoData) =>
    apiRequest<MissionPhoto>(`${API_CONFIG.ENDPOINTS.GALLERY}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Delete mission photo (authenticated admin proxy)
  delete: async (id: string): Promise<void> => {
    await apiRequest<void>(`${API_CONFIG.ENDPOINTS.GALLERY}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};