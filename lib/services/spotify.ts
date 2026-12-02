import { API_BASE_URL } from '@/lib/config';

const API_URL = API_BASE_URL;

export interface SpotifyNowPlaying {
  isPlaying: boolean;
  song: {
    title: string;
    artist: string;
    albumImageUrl: string | null;
  } | null;
  error?: string;
}

export const SpotifyService = {
  async getNowPlaying(): Promise<SpotifyNowPlaying> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      let response: Response;
      try {
        response = await fetch(`${API_URL}/spotify/now-playing`, {
          next: { revalidate: 0 },
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch {
      return {
        isPlaying: false,
        song: null,
      };
    }
  },
};
