'use client';

import { useState, useRef, useCallback } from 'react';
import useSWR from 'swr';
import { useReducedMotion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { API_BASE_URL } from '@/lib/config';
import type { PassportCardData } from '@/lib/features/passport-mrz';
import { PassportCoverFace } from './passport/PassportCoverFace';
import { PassportBioFace } from './passport/PassportBioFace';

async function fetchLanyardData(url: string): Promise<PassportCardData | null> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch lanyard data');
  }
  const result = await response.json();
  if (!result.success || !result.data) {
    throw new Error('No lanyard data available');
  }
  if (Array.isArray(result.data)) {
    return (result.data[0] as PassportCardData) || null;
  }
  return result.data as PassportCardData;
}

export function LanyardCard() {
  const [isFlipped, setIsFlipped] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const {
    data: lanyardData,
    isLoading,
    error,
  } = useSWR<PassportCardData | null>(
    `${API_BASE_URL}/api/about/lanyard`,
    fetchLanyardData,
    {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    }
  );

  // 3D tilt effect state (disabled when prefers-reduced-motion is active)
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (prefersReducedMotion || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const maxTilt = 7;
      const rotateY = ((x - centerX) / centerX) * maxTilt;
      const rotateX = ((centerY - y) / centerY) * maxTilt;
      const glareX = (x / rect.width) * 100;
      const glareY = (y / rect.height) * 100;
      setTilt({ rotateX, rotateY, glareX, glareY });
    },
    [prefersReducedMotion]
  );

  const handleMouseEnter = useCallback(() => {
    if (!prefersReducedMotion) {
      setIsHovering(true);
    }
  }, [prefersReducedMotion]);

  const handleMouseLeave = useCallback(() => {
    setIsHovering(false);
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
  }, []);

  const handleToggleFlip = useCallback(() => {
    setHasInteracted(true);
    setIsFlipped((prev) => !prev);
  }, []);

  if (isLoading) {
    return (
      <div className="relative w-full max-w-3xl mx-auto flex flex-col items-center justify-center py-8 px-4">
        <div
          className="flex items-center justify-center min-h-[360px]"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 text-[#0c282d] text-sm font-mono">
            <Loader2 className="w-5 h-5 animate-spin text-[#0891b2]" aria-hidden="true" />
            <span>Loading passport</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !lanyardData) {
    const errorMessage = error instanceof Error ? error.message : 'No lanyard data available';
    return (
      <div className="relative w-full max-w-3xl mx-auto flex flex-col items-center justify-center py-8 px-4">
        <div className="flex items-center justify-center min-h-[360px]" role="alert">
          <div className="text-center">
            <p className="text-[#0c282d] font-medium mb-2">Unable to load passport data</p>
            <p className="text-[#476f77] text-sm">{errorMessage}</p>
          </div>
        </div>
      </div>
    );
  }

  const fullName =
    [lanyardData.givenNames, lanyardData.surname].filter(Boolean).join(' ').trim() ||
    'passport holder';

  const activeTiltX = prefersReducedMotion ? 0 : tilt.rotateX;
  const activeTiltY = prefersReducedMotion ? 0 : tilt.rotateY;

  return (
    <div className="relative w-full h-full mx-auto flex flex-col items-center justify-between gap-4 sm:gap-5">
      {/* Screen-reader announcement when card flips */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {hasInteracted
          ? isFlipped
            ? `Showing biographical data page for ${fullName}`
            : 'Showing passport cover'
          : ''}
      </div>

      {/* Passport Card Section with 3D Flip */}
      <div className="relative z-10 w-full flex flex-col items-center">
        <div
          ref={cardRef}
          className="w-full flex items-center justify-center select-none"
          style={{ perspective: '1800px' }}
          onMouseMove={handleMouseMove}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div
            className="relative w-full max-w-[380px] sm:max-w-[480px] rounded-2xl"
            style={{ perspective: '1800px' }}
          >
            {/* Native accessible button outside preserve-3d so 3D Z-depth never intercepts pointer clicks */}
            <button
              type="button"
              onClick={handleToggleFlip}
              aria-pressed={isFlipped}
              aria-label={
                isFlipped
                  ? 'Flip passport card to front cover'
                  : 'Flip passport card to inspect biographical details'
              }
              className="absolute inset-0 z-30 rounded-2xl cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] focus-visible:ring-offset-2"
            />

            <div
              className="relative w-full rounded-2xl"
              style={{
                transform: `rotateX(${activeTiltX}deg) rotateY(${activeTiltY}deg)`,
                transition: prefersReducedMotion
                  ? 'none'
                  : isHovering
                    ? 'transform 0.1s ease-out, box-shadow 0.1s ease-out'
                    : 'transform 0.4s ease-out, box-shadow 0.4s ease-out',
                transformStyle: 'preserve-3d',
                WebkitTransformStyle: 'preserve-3d',
                boxShadow:
                  !prefersReducedMotion && isHovering
                    ? `${-activeTiltY * 1.5}px ${activeTiltX * 1.5}px 28px rgba(12,40,45,0.12)`
                    : '0 8px 24px rgba(12,40,45,0.06)',
              }}
            >
              <div
                className="relative w-full passport-card-frame"
                style={{
                  transformStyle: 'preserve-3d',
                  WebkitTransformStyle: 'preserve-3d',
                }}
              >
                <div
                  className="absolute inset-0 w-full h-full"
                  style={{
                    transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                    transformStyle: 'preserve-3d',
                    WebkitTransformStyle: 'preserve-3d',
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {/* FRONT SIDE - PASSPORT COVER */}
                  <div
                    aria-hidden={isFlipped}
                    className="absolute inset-0 w-full h-full rounded-2xl border border-[#0c282d]/15 passport-card-sharp"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(0deg) translateZ(1px)',
                      zIndex: isFlipped ? 1 : 2,
                      WebkitFontSmoothing: 'antialiased',
                    }}
                  >
                    <PassportCoverFace
                      data={lanyardData}
                      glareX={tilt.glareX}
                      glareY={tilt.glareY}
                      isHovering={isHovering}
                      reduceMotion={prefersReducedMotion}
                    />
                  </div>

                  {/* BACK SIDE - BIOGRAPHICAL DATA PAGE */}
                  <div
                    aria-hidden={!isFlipped}
                    className="absolute inset-0 w-full h-full rounded-2xl border border-[#0c282d]/15 passport-card-sharp"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg) translateZ(1px)',
                      zIndex: isFlipped ? 2 : 1,
                      WebkitFontSmoothing: 'antialiased',
                    }}
                  >
                    <PassportBioFace data={lanyardData} showFlipHint />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Philosophy Section */}
      <div className="w-full max-w-[480px] flex-1 flex">
        <div className="w-full p-5 rounded-2xl bg-white border border-[#0c282d]/10 shadow-xs flex flex-col items-center justify-center text-center space-y-2">
          <h4 className="text-[#476f77] font-mono text-xs">
            Philosophy
          </h4>
          <blockquote className="text-[#0c282d] text-sm sm:text-base leading-relaxed">
            &ldquo;Code like a <span className="text-[#0e7490] font-medium">developer</span>,
            think like a <span className="text-[#0e7490] font-medium">pilot</span>,
            persevere like a <span className="text-[#0e7490] font-medium">mountaineer</span>.
            Every challenge is just another peak to conquer.&rdquo;
          </blockquote>
        </div>
      </div>
    </div>
  );
}
