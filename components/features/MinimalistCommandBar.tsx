'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'motion/react';
import { Camera, Menu, X } from 'lucide-react';
import { Logo } from '@/components/ui/logo';

interface MinimalistCommandBarProps {
  activeSection: number;
  onNavigate: (index: number) => void;
  onGalleryToggle: () => void;
  totalSections: number;
}

interface SectionConfig {
  id: number;
  name: string;
}

const sections: SectionConfig[] = [
  { id: 0, name: 'Home' },
  { id: 1, name: 'About' },
  { id: 2, name: 'Education' },
  { id: 3, name: 'Experience' },
  { id: 4, name: 'Contact' },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function MinimalistCommandBar({
  activeSection,
  onNavigate,
  onGalleryToggle,
}: MinimalistCommandBarProps) {
  const { scrollYProgress } = useScroll();
  const [isVisible, setIsVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const lastScrollY = useRef(0);
  const scrollDirection = useRef<'up' | 'down'>('up');

  const progressScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentY = window.scrollY;
          setIsScrolled(currentY > 16);
          const direction = currentY > lastScrollY.current ? 'down' : 'up';

          if (Math.abs(currentY - lastScrollY.current) > 8) {
            if (direction !== scrollDirection.current) {
              scrollDirection.current = direction;
              setIsVisible(direction === 'up' || currentY < 100);
            }
          }

          lastScrollY.current = currentY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = useCallback(
    (id: number) => {
      onNavigate(id);
      setMobileOpen(false);
    },
    [onNavigate]
  );

  const handleGalleryClick = useCallback(() => {
    onGalleryToggle();
    setMobileOpen(false);
  }, [onGalleryToggle]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <>
      {/* Desktop Edge-Aligned Quiet Header */}
      <motion.header
        initial={false}
        animate={{
          y: isVisible ? 0 : -72,
          opacity: isVisible ? 1 : 0,
        }}
        transition={{ duration: 0.22, ease: EASE }}
        className={`hidden lg:block fixed top-0 left-0 right-0 z-50 transition-colors duration-150 ${
          isScrolled
            ? 'bg-[#E2F4F3]/95 backdrop-blur-md border-b border-[#0c282d]/10'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <nav
          className="max-w-6xl mx-auto px-6 sm:px-8 h-16 flex items-center justify-between gap-6"
          role="navigation"
          aria-label="Main navigation"
        >
          {/* Brand */}
          <button
            type="button"
            onClick={() => handleNavClick(0)}
            className="flex items-center gap-2.5 rounded-lg py-1 pr-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
            aria-label="Go to home"
          >
            <Logo size={26} />
            <span className="text-base font-medium text-[#0c282d] tracking-tight">
              Blimbing
            </span>
          </button>

          {/* Quiet Text Links + Single Gallery Action */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-1">
              {sections.map((section) => {
                const isActive = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => handleNavClick(section.id)}
                    className={`relative h-9 px-3 rounded-lg text-sm font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] ${
                      isActive
                        ? 'text-[#0c282d]'
                        : 'text-[#2d5f68] hover:text-[#0c282d] hover:bg-white/50'
                    }`}
                    aria-label={`Navigate to ${section.name}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span>{section.name}</span>
                    {isActive && (
                      <motion.span
                        layoutId="navActiveUnderline"
                        aria-hidden="true"
                        transition={{ duration: 0.22, ease: EASE }}
                        className="absolute bottom-1 left-3 right-3 h-0.5 rounded-full bg-[#0891b2]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleGalleryClick}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-sm font-medium text-[#0c282d] bg-white/90 hover:bg-white border border-[#0c282d]/12 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
              aria-label="Open gallery"
            >
              <Camera className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} aria-hidden="true" />
              <span>Gallery</span>
            </button>
          </div>
        </nav>

        {/* Subtle hairline scroll progress along bottom edge when scrolled */}
        {isScrolled && (
          <div className="absolute bottom-0 left-0 right-0 h-px bg-[#0c282d]/8 pointer-events-none">
            <motion.div
              className="h-full bg-[#0891b2] origin-left"
              style={{ scaleX: progressScale }}
            />
          </div>
        )}
      </motion.header>

      {/* Mobile Navigation */}
      <motion.nav
        initial={false}
        animate={{
          y: isVisible ? 0 : -64,
          opacity: isVisible ? 1 : 0,
        }}
        transition={{ duration: 0.2, ease: EASE }}
        className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-[#E2F4F3]/95 backdrop-blur-md border-b border-[#0c282d]/10"
        role="navigation"
        aria-label="Mobile navigation"
      >
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleNavClick(0)}
            className="flex items-center gap-2.5 min-h-11 px-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] rounded-lg"
            aria-label="Go to home"
          >
            <Logo size={26} />
            <span className="text-sm font-medium text-[#0c282d]">
              Blimbing
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleGalleryClick}
              className="flex items-center gap-1.5 h-11 px-3.5 rounded-lg bg-white border border-[#0c282d]/12 text-xs font-medium text-[#0c282d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
              aria-label="Open gallery"
            >
              <Camera className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} aria-hidden="true" />
              <span>Gallery</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex items-center justify-center w-11 h-11 rounded-lg bg-white border border-[#0c282d]/12 text-[#0c282d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? (
                <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-px bg-[#0c282d]/10 pointer-events-none">
          <motion.div
            className="h-full bg-[#0891b2] origin-left"
            style={{ scaleX: progressScale }}
          />
        </div>
      </motion.nav>

      {/* Mobile Dropdown Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: EASE }}
              className="lg:hidden fixed inset-0 z-40 bg-[#0c282d]/30 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: EASE }}
              className="lg:hidden fixed top-[4.5rem] left-4 right-4 z-50 rounded-xl bg-white border border-[#0c282d]/12 shadow-lg overflow-hidden"
            >
              <div className="p-2 space-y-1">
                {sections.map((section) => {
                  const isActive = activeSection === section.id;

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => handleNavClick(section.id)}
                      className={`w-full flex items-center justify-between min-h-11 px-3 rounded-lg text-left text-sm font-medium transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-[#0c282d] text-white'
                          : 'text-[#2d5f68] hover:bg-[#E2F4F3]/60 hover:text-[#0c282d]'
                      }`}
                    >
                      <span>{section.name}</span>
                      {isActive && (
                        <span className="text-xs font-mono text-white/80">
                          Current
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
