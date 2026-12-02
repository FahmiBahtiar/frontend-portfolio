'use client';

import { memo, type RefObject } from 'react';
import { Crosshair, Mountain, X } from 'lucide-react';

interface AviationHUDProps {
  currentIndex: number;
  totalImages: number;
  location?: string;
  altitude?: string;
  coordinates?: string;
  onClose?: () => void;
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
}

export const AviationHUD = memo(function AviationHUD({
  currentIndex,
  totalImages,
  location = '',
  altitude = '',
  coordinates = '',
  onClose,
  closeButtonRef,
}: AviationHUDProps) {
  return (
    <div className="relative px-4 md:px-8 py-4">
      <div className="relative max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#0c282d]/10">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span className="text-[#0c282d] text-xs font-mono font-medium">Mission active</span>
            </div>
            <div className="hidden md:flex items-center gap-2 text-[#0c282d] text-xs font-mono tabular-nums">
              <Crosshair className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
              <span>Photo {String(currentIndex + 1).padStart(3, '0')}/{String(totalImages).padStart(3, '0')}</span>
            </div>
          </div>

          <div className="hidden md:block">
            <div className="px-3.5 py-1.5 rounded-lg bg-white border border-[#0c282d]/10">
              <div className="flex items-center gap-2 text-[#0c282d] font-mono text-xs font-medium">
                <Mountain className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                <span>{location}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#0c282d]/10">
              <span className="text-xs text-[#476f77] font-mono">Alt</span>
              <span className="text-[#0e7490] font-mono text-xs font-medium tabular-nums">{altitude}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#0c282d]/10">
              <span className="text-xs text-[#476f77] font-mono hidden md:inline">GPS</span>
              <span className="text-[#0e7490] font-mono text-xs font-medium tabular-nums">{coordinates}</span>
            </div>
            {onClose && (
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close gallery"
                className="w-11 h-11 rounded-lg bg-white border border-[#0c282d]/15 hover:bg-[#F7FBFB] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-center shadow-xs cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
              >
                <X className="w-4 h-4 text-[#0c282d]" strokeWidth={1.5} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="md:hidden mt-2 flex items-center justify-center">
          <div className="flex items-center gap-2 text-[#0c282d] text-xs font-mono tabular-nums">
            <Crosshair className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
            <span>Photo {String(currentIndex + 1).padStart(3, '0')}/{String(totalImages).padStart(3, '0')}</span>
          </div>
        </div>
      </div>
    </div>
  );
});
