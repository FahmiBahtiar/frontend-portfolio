import { getHeroProfileServer } from '@/lib/services/server-data';
import { HomeClient } from '@/components/sections/HomeClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialHeroProfile = (await getHeroProfileServer({ live: true })) ?? null;
  return <HomeClient initialHeroProfile={initialHeroProfile} />;
}
