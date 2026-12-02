'use client';

import { memo, useState, useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import useSWR from 'swr';
import { ArrowDown, Quote, Radio } from 'lucide-react';
import { HeroService } from '@/lib/services/hero';
import { SpotifyService } from '@/lib/services/spotify';
import { HeroGlyphScene, type HeroTelemetryCallout } from '@/components/features/HeroGlyphScene';
import { motionTokens } from '@/lib/motion-tokens';
import type { HeroProfile } from '@/lib/types/admin';

interface CinematicHeroProps {
  onNavigate: (page: number) => void;
  initialHeroProfile?: HeroProfile | null;
  isReady?: boolean;
}

function cleanText(text?: string): string {
  if (!text) return '';
  return text
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

const TypingRole = memo(function TypingRole({
  titles,
  reduceMotion,
}: {
  titles: string[];
  reduceMotion: boolean;
}) {
  const [titleIndex, setTitleIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (reduceMotion || titles.length === 0) return;

    const currentText = titles[titleIndex % titles.length] || '';

    if (!isDeleting) {
      if (charIndex < currentText.length) {
        const timer = setTimeout(() => setCharIndex((prev) => prev + 1), 45);
        return () => clearTimeout(timer);
      }
      if (titles.length > 1) {
        const timer = setTimeout(() => setIsDeleting(true), 2600);
        return () => clearTimeout(timer);
      }
    } else {
      if (charIndex > 0) {
        const timer = setTimeout(() => setCharIndex((prev) => prev - 1), 24);
        return () => clearTimeout(timer);
      }
      const timer = setTimeout(() => {
        setIsDeleting(false);
        setTitleIndex((prev) => (prev + 1) % titles.length);
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [charIndex, isDeleting, titleIndex, titles, reduceMotion]);

  if (titles.length === 0) return null;

  const currentText = titles[titleIndex % titles.length] || '';
  const displayText = reduceMotion ? currentText : currentText.slice(0, charIndex);

  return (
    <p className="text-base sm:text-lg font-medium text-[#0e7490] mb-3 sm:mb-4 min-h-[1.75rem] flex items-center">
      <span>{displayText}</span>
      {!reduceMotion && (
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
          className="inline-block w-0.5 h-5 bg-[#0891b2] ml-1"
        />
      )}
    </p>
  );
});

export function CinematicHero({
  onNavigate,
  initialHeroProfile,
  isReady = true,
}: CinematicHeroProps) {
  const reduceMotion = Boolean(useReducedMotion());

  const { data: heroProfile } = useSWR(
    'heroProfile',
    () => HeroService.getHeroProfile(),
    {
      fallbackData: initialHeroProfile ?? undefined,
      revalidateOnMount: !initialHeroProfile,
      revalidateOnFocus: false,
      errorRetryCount: 2,
      errorRetryInterval: 1500,
    }
  );

  const { data: spotifyData } = useSWR(
    'spotifyData',
    () => SpotifyService.getNowPlaying(),
    {
      refreshInterval: 60000,
      errorRetryCount: 0,
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    }
  );

  const subtitles = useMemo(
    () => (heroProfile?.titles && heroProfile.titles.length > 0 ? heroProfile.titles : []),
    [heroProfile]
  );

  const nameLines = useMemo(() => {
    const fullName = heroProfile?.name || 'Fahmi Bahtiar Adi Nugroho';
    const words = fullName.split(' ');
    if (words.length <= 2) return [fullName];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }, [heroProfile]);

  const callouts = useMemo<HeroTelemetryCallout[]>(() => {
    const disciplines = (heroProfile?.techStack || [])
      .map((item) => item.label)
      .filter(Boolean)
      .join(' / ');

    const audioValue =
      spotifyData?.isPlaying && spotifyData.song
        ? cleanText(spotifyData.song.title)
        : 'Cockpit audio standby';

    const audioSubvalue =
      spotifyData?.isPlaying && spotifyData.song
        ? cleanText(spotifyData.song.artist)
        : 'Spotify idle';

    return [
      {
        id: 'status',
        label: 'Current role',
        value: heroProfile?.status || 'Available',
        subvalue: 'Active deployment',
        isLive: true,
      },
      {
        id: 'disciplines',
        label: 'Disciplines',
        value: disciplines || 'Development / Aviation / Mountaineer',
        subvalue: 'ALPHA-01 / BRAVO-02 / CHARLIE-03',
      },
      {
        id: 'audio',
        label: 'Audio telemetry',
        value: audioValue,
        subvalue: audioSubvalue,
        isLive: Boolean(spotifyData?.isPlaying),
      },
      {
        id: 'base',
        label: 'Base coordinates',
        value: heroProfile?.location || 'Semarang, Indonesia',
        subvalue: "7°00'S 110°24'E",
      },
    ];
  }, [heroProfile, spotifyData]);

  const show = isReady || reduceMotion;

  return (
    <div className="relative min-h-dvh w-full flex items-center bg-[#E2F4F3]">
      <div className="w-full max-w-6xl mx-auto px-6 sm:px-8 pt-20 pb-10 lg:py-20">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[1fr_1.25fr] gap-6 sm:gap-8 items-center">
          {/* Left Column: Calm Space, Display Name, Role & Actions */}
          <div className="flex flex-col items-start text-left min-w-0">
            {heroProfile?.badge && (
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={{
                  duration: motionTokens.duration.normal,
                  ease: motionTokens.easing.smooth,
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 border border-[#0c282d]/10 text-xs font-medium text-[#2d5f68] mb-4 shadow-2xs"
              >
                <Quote className="w-3.5 h-3.5 text-[#0891b2] shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>&ldquo;{cleanText(heroProfile.badge)}&rdquo;</span>
              </motion.div>
            )}

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] xl:text-[3.75rem] font-medium tracking-[-0.03em] leading-[1.04] text-[#0c282d] mb-3 sm:mb-4 text-balance">
              {nameLines.map((line, i) => (
                <motion.span
                  key={i}
                  className="block"
                  initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                  transition={{
                    duration: motionTokens.duration.slow,
                    delay: i * 0.07,
                    ease: motionTokens.easing.smooth,
                  }}
                >
                  {line}
                </motion.span>
              ))}
            </h1>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{
                duration: motionTokens.duration.normal,
                delay: 0.14,
                ease: motionTokens.easing.smooth,
              }}
            >
              <TypingRole titles={subtitles} reduceMotion={reduceMotion} />
            </motion.div>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{
                duration: motionTokens.duration.normal,
                delay: 0.2,
                ease: motionTokens.easing.smooth,
              }}
              className="text-[#2d5f68] text-base sm:text-lg max-w-[44ch] leading-relaxed mb-6 lg:mb-8 text-pretty"
            >
              {heroProfile?.description || ''}
            </motion.p>

            {/* Primary & Secondary Actions */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{
                duration: motionTokens.duration.normal,
                delay: 0.26,
                ease: motionTokens.easing.smooth,
              }}
              className="flex flex-wrap items-center gap-2.5 sm:gap-3"
            >
              <button
                type="button"
                onClick={() => onNavigate(3)}
                className="inline-flex items-center gap-2 h-11 px-4 sm:px-5 rounded-lg bg-[#0c282d] hover:bg-[#163e46] active:scale-[0.98] text-white font-medium text-sm transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] focus-visible:ring-offset-2"
              >
                <span>Explore projects & flights</span>
                <ArrowDown className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(4)}
                className="inline-flex items-center gap-2 h-11 px-4 sm:px-5 rounded-lg bg-white hover:bg-[#F7FBFB] active:scale-[0.98] border border-[#0c282d]/15 text-[#0c282d] font-medium text-sm transition-[background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] focus-visible:ring-offset-2"
              >
                <Radio className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} aria-hidden="true" />
                <span>Contact</span>
              </button>
            </motion.div>
          </div>

          {/* Right Column: Glyph-Rendered Aircraft & Alpine Ridge with Pinned Telemetry */}
          <div className="min-w-0">
            <HeroGlyphScene callouts={callouts} isReady={show} />
          </div>
        </div>
      </div>
    </div>
  );
}
