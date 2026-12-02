'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AviationHUD } from '@/components/features/AviationHUD';
import { CockpitCarousel } from '@/components/features/CockpitCarousel';
import { FlightDataCard } from '@/components/features/FlightDataCard';
import { useGallery } from '@/lib/hooks/useGallery';
import { cld } from '@/lib/cloudinary';
import { Loader2, AlertTriangle, ShieldAlert, X } from 'lucide-react';

interface PageGalleryProps {
  onClose?: () => void;
}

export function PageGallery({ onClose }: PageGalleryProps = {}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  // Use optimized gallery hook with automatic caching
  const { photos: missionPhotos, isLoading, isError } = useGallery();

  useEffect(() => {
    if (closeBtnRef.current) {
      closeBtnRef.current.focus();
    } else {
      sectionRef.current?.focus();
    }
  }, [isLoading, isError, missionPhotos.length]);

  // Memoize current data to prevent unnecessary recalculations. The full-bleed
  // background is a raw Cloudinary URL, so route it through cld() for an
  // optimized (WebP/AVIF, width-capped) delivery — it's not a next/image <Image>.
  const currentBackground = useMemo(() => {
    const src = missionPhotos[currentIndex]?.image;
    return src ? cld(src, { width: 1920 }) : src;
  }, [missionPhotos, currentIndex]);
  const currentPhotoData = useMemo(() => missionPhotos[currentIndex], [missionPhotos, currentIndex]);

  // Adapter for CockpitCarousel - memoized
  const carouselItems = useMemo(() => 
    missionPhotos.map((photo, index) => ({
      id: photo.id || index,
      image: photo.image,
    })),
    [missionPhotos]
  );

  const handlePaginate = useCallback((direction: number) => {
    setCurrentIndex((prevIndex) => {
      let nextIndex = prevIndex + direction;
      if (nextIndex < 0) nextIndex = missionPhotos.length - 1;
      if (nextIndex >= missionPhotos.length) nextIndex = 0;
      return nextIndex;
    });
  }, [missionPhotos.length]);

  // Preload adjacent images for smoother transitions
  useEffect(() => {
    if (!missionPhotos.length) return;

    let isMounted = true;
    const preloadImage = (index: number) => {
      const src = missionPhotos[index]?.image;
      if (src) {
        const img = new Image();
        img.src = cld(src, { width: 1920 });
      }
    };

    const nextIndex = (currentIndex + 1) % missionPhotos.length;
    const prevIndex = (currentIndex - 1 + missionPhotos.length) % missionPhotos.length;
    
    // Defer preloading slightly to not block the main thread during animations
    const timer = setTimeout(() => {
      if (isMounted) {
        preloadImage(nextIndex);
        preloadImage(prevIndex);
      }
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [currentIndex, missionPhotos]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') handlePaginate(-1);
      if (e.key === 'ArrowRight') handlePaginate(1);
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePaginate]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#E2F4F3] flex items-center justify-center relative">
        {onClose && (
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="fixed top-4 right-4 md:right-8 z-20 w-11 h-11 rounded-lg bg-white border border-[#0c282d]/15 hover:bg-[#F7FBFB] flex items-center justify-center shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
          >
            <X className="w-4 h-4 text-[#0c282d]" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
        <div className="text-center p-8 border border-[#0c282d]/10 bg-white rounded-2xl shadow-sm">
          <Loader2 className="w-8 h-8 text-[#0891b2] animate-spin mx-auto mb-3" />
          <div className="text-[#0c282d] font-mono text-sm font-medium">Establishing link</div>
          <div className="text-[#476f77] font-mono text-xs mt-1">Loading mission gallery</div>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="min-h-screen bg-[#E2F4F3] flex items-center justify-center relative">
        {onClose && (
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="fixed top-4 right-4 md:right-8 z-20 w-11 h-11 rounded-lg bg-white border border-[#0c282d]/15 hover:bg-[#F7FBFB] flex items-center justify-center shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
          >
            <X className="w-4 h-4 text-[#0c282d]" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
        <div className="text-center p-8 border border-red-200 bg-white rounded-2xl shadow-sm">
          <AlertTriangle className="w-8 h-8 text-red-600 mx-auto mb-3" strokeWidth={1.5} />
          <div className="text-red-700 font-mono text-sm font-medium">Signal lost</div>
          <div className="text-[#476f77] font-mono text-xs mt-1">Mission data unavailable</div>
        </div>
      </div>
    );
  }

  // Empty state
  if (missionPhotos.length === 0) {
    return (
      <div className="min-h-screen bg-[#E2F4F3] flex items-center justify-center relative">
        {onClose && (
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="fixed top-4 right-4 md:right-8 z-20 w-11 h-11 rounded-lg bg-white border border-[#0c282d]/15 hover:bg-[#F7FBFB] flex items-center justify-center shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
          >
            <X className="w-4 h-4 text-[#0c282d]" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
        <div className="text-center p-8 border border-[#0c282d]/10 bg-white rounded-2xl shadow-sm">
          <ShieldAlert className="w-8 h-8 text-[#0891b2] mx-auto mb-3" strokeWidth={1.5} />
          <div className="text-[#0c282d] font-mono text-sm font-medium">No photos found</div>
          <div className="text-[#476f77] font-mono text-xs mt-1">Awaiting mission data</div>
        </div>
      </div>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="relative h-full min-h-screen w-full bg-[#E2F4F3] overflow-x-hidden overflow-y-auto select-none outline-none"
      aria-label="Mission gallery"
      tabIndex={0}
    >
      {/* Subtle Background Photo */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          className="fixed inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.25 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          style={{
            backgroundImage: `url('${currentBackground}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          aria-hidden="true"
        />
      </AnimatePresence>

      {/* Frosted Ice Light Overlays */}
      <div className="fixed inset-0 backdrop-blur-xl bg-[#E2F4F3]/85 z-[1] pointer-events-none" />

      {/* Content */}
      <main className="relative z-[10] min-h-[100dvh] flex flex-col pt-[max(env(safe-area-inset-top),0.5rem)] pb-[max(env(safe-area-inset-bottom),1rem)]">
        <header className="shrink-0 w-full">
          <AviationHUD
            currentIndex={currentIndex}
            totalImages={missionPhotos.length}
            location={currentPhotoData?.location || ''}
            altitude={currentPhotoData?.altitude || ''}
            coordinates={currentPhotoData?.coordinates || ''}
            onClose={onClose}
            closeButtonRef={closeBtnRef}
          />
        </header>

        <div className="flex-1 flex flex-col items-center justify-center gap-3 md:gap-4 px-4 md:px-6 w-full max-w-6xl mx-auto">
          <div className="w-full relative">
            <CockpitCarousel items={carouselItems} currentIndex={currentIndex} />
          </div>

          <div className="w-full relative z-20">
            <FlightDataCard
              onPaginate={handlePaginate}
              photoData={currentPhotoData}
            />
          </div>
        </div>

        {/* Bottom Metadata Row */}
        <footer className="hidden lg:flex items-center justify-between w-full max-w-6xl mx-auto px-8 pt-2 pb-3 pointer-events-none shrink-0 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[#0e7490] font-medium">Flight log</span>
            <span className="text-[#476f77]">·</span>
            <span className="text-[#0c282d]">Aerial reconnaissance · Archive verified</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[#0e7490] font-medium">Sync active</span>
            <span className="text-[#476f77]">·</span>
            <span className="text-[#0c282d] font-medium tabular-nums">
              {currentPhotoData?.date ? new Date(currentPhotoData.date).toISOString().split('T')[0] : '—'}
            </span>
          </div>
        </footer>
      </main>
    </section>
  );
}
