import { preload } from 'swr';
import { API_BASE_URL } from '@/lib/config';
import { AboutService } from '@/lib/services/about';
import { EducationService } from '@/lib/services/education';
import type { FlightEntry, HangarItem } from '@/lib/types/admin';

const flightFetcher = async (url: string): Promise<FlightEntry[]> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch data');
  const result = await res.json();
  return result.success && result.data
    ? result.data.sort((a: FlightEntry, b: FlightEntry) => a.order - b.order)
    : [];
};

const hangarFetcher = async (url: string): Promise<HangarItem[]> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch data');
  const result = await res.json();
  return result.success && result.data
    ? result.data.sort((a: HangarItem, b: HangarItem) => a.order - b.order)
    : [];
};

const jsonFetcher = (url: string) => fetch(url).then((res) => res.json());

/**
 * Preload below-the-fold sections into SWR cache during idle time.
 * Hero data is already SSR-hydrated, so it is excluded here.
 */
export function preloadAllSections() {
  const safePreload = <T>(promise: Promise<T>) => {
    void Promise.resolve(promise).catch(() => undefined);
  };

  try {
    // About Section
    safePreload(preload('passions', () => AboutService.getPassions()));
    safePreload(preload('highlights', () => AboutService.getHighlights()));

    // Education Section
    safePreload(preload('educationRecords', () => EducationService.getEducationRecords()));
    safePreload(preload('achievementsData', () => EducationService.getAchievements()));

    // Experience & Projects Section
    safePreload(preload(`${API_BASE_URL}/api/experience/flights`, flightFetcher));
    safePreload(preload(`${API_BASE_URL}/api/experience/projects`, hangarFetcher));

    // Contact Section
    safePreload(preload('/api/contact-info', jsonFetcher));
  } catch (err) {
    // Non-critical background task
    console.warn('Background prefetch error:', err);
  }
}
