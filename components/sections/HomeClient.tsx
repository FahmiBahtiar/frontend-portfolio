'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence, useInView } from 'motion/react';
import { preloadAllSections } from '@/lib/services/prefetch';
import { apiRequestWithRetry, API_CONFIG, type ApiResponse } from '@/lib/api';
import type { HeroProfile } from '@/lib/types/admin';

// Eager load hero, navigation & loading screen
import { Page1Hero } from '@/components/sections/Page1Hero';
import { MinimalistCommandBar } from '@/components/features/MinimalistCommandBar';
import { LoadingScreen } from '@/components/features/LoadingScreen';

// Lazy load below-the-fold sections to keep initial JS & main-thread work minimal
const Page2Portfolio = dynamic(() =>
  import('@/components/sections/Page2Portfolio').then((mod) => ({ default: mod.Page2Portfolio }))
);
const Page3Education = dynamic(() =>
  import('@/components/sections/Page3Education').then((mod) => ({ default: mod.Page3Education }))
);
const Page4ExperienceProjects = dynamic(() =>
  import('@/components/sections/Page4ExperienceProjects').then((mod) => ({
    default: mod.Page4ExperienceProjects,
  }))
);
const Page5Contact = dynamic(() =>
  import('@/components/sections/Page5Contact').then((mod) => ({ default: mod.Page5Contact }))
);
const PageGallery = dynamic(
  () => import('@/components/sections/Page4Gallery').then((mod) => ({ default: mod.PageGallery })),
  { ssr: false }
);
const Footer = dynamic(() => import('@/components/layout/Footer'));

function LazySection({
  id,
  index,
  eager,
  onRegister,
  children,
}: {
  id: string;
  index: number;
  eager: boolean;
  onRegister: (index: number, el: HTMLDivElement | null) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '300px 0px' });
  const setRefs = useCallback(
    (el: HTMLDivElement | null) => {
      ref.current = el;
      onRegister(index, el);
    },
    [onRegister, index]
  );
  return (
    <div id={id} ref={setRefs} className="min-h-dvh">
      {(eager || inView) && children}
    </div>
  );
}

interface HomeClientProps {
  initialHeroProfile: HeroProfile | null;
}

export function HomeClient({ initialHeroProfile }: HomeClientProps) {
  const hasInitialHero = Boolean(initialHeroProfile);
  const [resolvedHeroProfile, setResolvedHeroProfile] = useState<HeroProfile | null>(
    initialHeroProfile
  );
  const [isLoading, setIsLoading] = useState(!hasInitialHero);
  const [isHeroReady, setIsHeroReady] = useState(hasInitialHero);
  const [isApiLoaded, setIsApiLoaded] = useState(hasInitialHero);
  const [isWarmingUp, setIsWarmingUp] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [activeSection, setActiveSection] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [sectionsLoaded, setSectionsLoaded] = useState(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const hasContent = Boolean(resolvedHeroProfile);

  const sections = [
    { id: 'hero', name: 'Hero', component: Page1Hero },
    { id: 'about', name: 'About', component: Page2Portfolio },
    { id: 'education', name: 'Education', component: Page3Education },
    { id: 'experience', name: 'Experience', component: Page4ExperienceProjects },
    { id: 'contact', name: 'Contact', component: Page5Contact },
  ];

  const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);

  const registerSectionRef = useCallback((index: number, el: HTMLDivElement | null) => {
    sectionRefs.current[index] = el;
  }, []);

  const handleLoadingExitStart = useCallback(() => {
    setIsHeroReady(true);
  }, []);

  const handleLoadingComplete = useCallback(() => {
    setIsHeroReady(true);
    setIsLoading(false);
  }, []);

  const handleRetry = useCallback(() => {
    setApiError(null);
    setIsWarmingUp(false);
    setIsApiLoaded(false);
    setRetryNonce((prev) => prev + 1);
  }, []);

  // Verify backend connectivity client-side if SSR could not reach the backend
  useEffect(() => {
    if (initialHeroProfile) return;

    const controller = new AbortController();
    let cancelled = false;

    apiRequestWithRetry<ApiResponse<HeroProfile>>(
      API_CONFIG.PUBLIC_ENDPOINTS.HERO_PROFILE,
      { signal: controller.signal },
      3,
      {
        timeoutMs: 4000,
        delays: [1500, 2500],
        onWarmingUp: () => {
          if (!cancelled) setIsWarmingUp(true);
        },
        onSuccess: () => {
          if (!cancelled) setIsWarmingUp(false);
        },
      }
    )
      .then((response) => {
        if (cancelled) return;
        if (!response?.data) {
          setIsWarmingUp(false);
          setIsApiLoaded(false);
          setApiError('Unable to connect to server. Please try again later.');
          return;
        }
        setResolvedHeroProfile(response.data);
        setApiError(null);
        setIsWarmingUp(false);
        setIsApiLoaded(true);
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted) return;
        setIsWarmingUp(false);
        setIsApiLoaded(false);
        setApiError('Unable to connect to server. Please try again later.');
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [initialHeroProfile, retryNonce]);

  // Lock body scroll briefly while loading screen is active
  useEffect(() => {
    if (isLoading) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isLoading]);

  // Defer preloading below-the-fold sections until backend is confirmed & Hero is idle
  useEffect(() => {
    if (!isApiLoaded || typeof window === 'undefined') return;
    let idleId: number | undefined;

    const schedulePreload = () => {
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(() => preloadAllSections(), { timeout: 4000 });
      } else {
        preloadAllSections();
      }
    };

    const timerId = setTimeout(schedulePreload, 2500);

    return () => {
      clearTimeout(timerId);
      if (idleId !== undefined) {
        const win = window as Window & { cancelIdleCallback?: (id: number) => void };
        if (typeof win.cancelIdleCallback === 'function') win.cancelIdleCallback(idleId);
      }
    };
  }, [isApiLoaded]);

  const handleNavigate = useCallback((sectionIndex: number) => {
    setSectionsLoaded(true);

    const targetSection = sectionRefs.current[sectionIndex];
    if (!targetSection) return;

    requestAnimationFrame(() => {
      const navOffset = sectionIndex === 0 ? 0 : 50;
      const targetRect = targetSection.getBoundingClientRect();
      const targetY = Math.max(0, targetRect.top + window.scrollY - navOffset);
      const startY = window.scrollY;
      const distance = targetY - startY;

      if (Math.abs(distance) < 5) return;

      const duration = Math.min(950, Math.max(450, Math.abs(distance) * 0.35));
      let startTime: number | null = null;

      const easeInOutCubic = (t: number) =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      let isCancelled = false;

      const onUserInterrupt = () => {
        isCancelled = true;
        window.removeEventListener('wheel', onUserInterrupt);
        window.removeEventListener('touchstart', onUserInterrupt);
      };

      window.addEventListener('wheel', onUserInterrupt, { passive: true });
      window.addEventListener('touchstart', onUserInterrupt, { passive: true });

      const step = (currentTime: number) => {
        if (isCancelled) return;
        if (startTime === null) startTime = currentTime;
        const progress = Math.min((currentTime - startTime) / duration, 1);
        const ease = easeInOutCubic(progress);

        window.scrollTo(0, startY + distance * ease);

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          window.removeEventListener('wheel', onUserInterrupt);
          window.removeEventListener('touchstart', onUserInterrupt);
        }
      };

      requestAnimationFrame(step);
    });
  }, []);

  const handleGalleryToggle = useCallback(() => {
    setShowGallery((prev) => {
      if (!prev && typeof document !== 'undefined') {
        previousFocusRef.current = document.activeElement as HTMLElement | null;
      }
      return !prev;
    });
  }, []);

  useEffect(() => {
    if (!showGallery) {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowGallery(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGallery]);

  // Scroll spy with Intersection Observer
  useEffect(() => {
    if (!hasContent) return;
    const refsSnapshot = sectionRefs.current.slice();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = refsSnapshot.findIndex((ref) => ref === entry.target);
            if (index !== -1) {
              setActiveSection(index);
            }
          }
        });
      },
      {
        root: null,
        rootMargin: '-20% 0px -60% 0px',
        threshold: 0,
      }
    );

    refsSnapshot.forEach((section) => {
      if (section) observer.observe(section);
    });

    return () => {
      refsSnapshot.forEach((section) => {
        if (section) observer.unobserve(section);
      });
      observer.disconnect();
    };
  }, [sectionsLoaded, hasContent]);

  return (
    <>
      {/* Skip to main content link for accessibility */}
      {hasContent && (
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[200] focus:px-4 focus:py-2 focus:bg-[#0c282d] focus:text-white focus:rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0891b2]"
        >
          Skip to main content
        </a>
      )}

      {/* Loading / API Error Screen Overlay */}
      {isLoading && (
        <LoadingScreen
          onExitStart={handleLoadingExitStart}
          onComplete={handleLoadingComplete}
          onRetry={handleRetry}
          isApiLoaded={isApiLoaded}
          isWarmingUp={isWarmingUp}
          apiError={apiError}
        />
      )}

      {hasContent && (
        <div
          className="relative min-h-dvh w-full flex flex-col justify-between overflow-x-clip bg-[#E2F4F3] text-[#0c282d]"
          aria-hidden={isLoading || undefined}
        >
          <MinimalistCommandBar
            activeSection={activeSection}
            onNavigate={handleNavigate}
            onGalleryToggle={handleGalleryToggle}
            totalSections={sections.length}
          />

          <main id="main-content" tabIndex={-1} className="flex-1 relative z-[2] focus:outline-none">
            {sections.map((section, index) => {
              const SectionComponent = section.component;
              return (
                <LazySection
                  key={section.id}
                  id={section.id}
                  index={index}
                  eager={index === 0 || sectionsLoaded}
                  onRegister={registerSectionRef}
                >
                  {section.id === 'hero' ? (
                    <Page1Hero
                      onNavigate={handleNavigate}
                      initialHeroProfile={resolvedHeroProfile}
                      isReady={isHeroReady}
                    />
                  ) : (
                    <SectionComponent onNavigate={handleNavigate} />
                  )}
                </LazySection>
              );
            })}
          </main>

          <Footer />

          <AnimatePresence mode="wait">
            {showGallery && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Mission gallery"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-0 z-[100]"
              >
                <PageGallery onClose={handleGalleryToggle} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}
