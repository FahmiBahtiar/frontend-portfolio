'use client';

import { motion, useInView } from 'motion/react';
import { useState, useEffect, useRef } from 'react';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [lastModified, setLastModified] = useState<string>('2025.11.04');
  const footerRef = useRef<HTMLElement>(null);
  const isInView = useInView(footerRef, { once: true, amount: 0.1 });

  useEffect(() => {
    if (!isInView) return;
    let cancelled = false;

    const fetchLastModified = async () => {
      try {
        const response = await fetch('/api/last-modified');
        if (response.ok && !cancelled) {
          const data = await response.json();
          if (data.success && data.formattedDate) {
            const [month, day, year] = data.formattedDate.split('/');
            setLastModified(`${year}.${month.padStart(2, '0')}.${day.padStart(2, '0')}`);
          }
        }
      } catch (err) {
        console.error('Failed to fetch last modified date:', err);
      }
    };

    fetchLastModified();
    return () => {
      cancelled = true;
    };
  }, [isInView]);

  return (
    <footer
      ref={footerRef}
      className="w-full mt-auto relative z-[2] bg-white border-t border-[#0c282d]/10"
      aria-label="Site footer"
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-6xl mx-auto px-6 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3"
      >
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
          <p className="text-xs text-[#476f77] tabular-nums">
            © {currentYear} Blimbing. All rights reserved.
          </p>
          <span className="hidden sm:block w-1 h-1 rounded-full bg-[#0c282d]/20" />
          <p className="text-xs text-[#476f77] font-mono tabular-nums">
            Updated {lastModified}
          </p>
        </div>

        <p className="text-xs text-[#476f77]">
          Designed and built by{' '}
          <span className="text-[#0c282d] font-medium">
            Fahmi Bahtiar
          </span>
        </p>
      </motion.div>
    </footer>
  );
}
