import { CinematicHero } from '@/components/features/CinematicHero';
import type { HeroProfile } from '@/lib/types/admin';

interface Page1HeroProps {
  onNavigate: (page: number) => void;
  initialHeroProfile?: HeroProfile | null;
  isReady?: boolean;
}

export function Page1Hero({ onNavigate, initialHeroProfile, isReady = true }: Page1HeroProps) {
  return (
    <CinematicHero
      onNavigate={onNavigate}
      initialHeroProfile={initialHeroProfile}
      isReady={isReady}
    />
  );
}
