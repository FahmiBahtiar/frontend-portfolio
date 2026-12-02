import { RefreshCw } from 'lucide-react';
import type { PassportCardData } from '@/lib/features/passport-mrz';
import {
  IcaoChipIcon,
  PassportCrestEmblem,
  PassportGuillocheBackdrop,
} from './PassportSecurityBackdrop';

type PassportCoverFaceProps = {
  data: PassportCardData;
  glareX: number;
  glareY: number;
  isHovering: boolean;
  reduceMotion: boolean;
};

export function PassportCoverFace({
  data,
  glareX,
  glareY,
  isHovering,
  reduceMotion,
}: PassportCoverFaceProps) {
  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden bg-gradient-to-b from-[#F7FBFB] via-[#EDF8F8] to-[#E2F4F3] p-6 sm:p-8 flex flex-col items-center justify-between text-[#0c282d]">
      <PassportGuillocheBackdrop variant="cover" />

      {/* Classic double-line embossed passport cover border */}
      <div
        className="absolute inset-3 rounded-xl border border-[#0891b2]/25 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute inset-4 rounded-lg border border-[#0c282d]/10 pointer-events-none"
        aria-hidden="true"
      />

      {/* Subtle pointer glare (disabled when reduced motion is preferred) */}
      {!reduceMotion && (
        <div
          className="absolute inset-0 z-20 pointer-events-none rounded-2xl transition-opacity duration-200"
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.55) 0%, transparent 60%)`,
            opacity: isHovering ? 1 : 0,
          }}
        />
      )}

      {/* Top Issuing Authority */}
      <div className="w-full text-center z-10 pt-2 space-y-1.5">
        <p className="text-[#0e7490] text-[10px] font-mono tracking-[0.24em] uppercase font-medium">
          {data.countryCode || 'IDN'} · {data.type ? data.type.split(' ')[0].toUpperCase() : 'P'}
        </p>
        <h3 className="text-[#0c282d] font-semibold tracking-[0.2em] uppercase text-sm sm:text-base">
          {data.serviceName}
        </h3>
        <div className="w-20 h-px bg-[#0891b2]/30 mx-auto" aria-hidden="true" />
      </div>

      {/* Centerpiece Passport Crest & Title */}
      <div className="flex flex-col items-center justify-center flex-1 z-10 py-4">
        <PassportCrestEmblem className="w-32 h-32 sm:w-40 sm:h-40" />

        <div className="mt-6 text-center space-y-1.5">
          <p className="text-[#0c282d] text-sm sm:text-base font-semibold tracking-[0.2em] uppercase">
            {data.passportLabel}
          </p>
          <p className="text-[#476f77] text-xs sm:text-sm font-mono tracking-[0.18em] uppercase">
            {data.serviceType}
          </p>
        </div>
      </div>

      {/* Bottom ICAO e-Passport Chip & Flip Cue */}
      <div className="flex flex-col items-center gap-3 pb-1 z-10" aria-hidden="true">
        <IcaoChipIcon className="w-8 h-5" tone="light" />
        <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg border border-[#0c282d]/15 bg-white text-[#0c282d] text-xs font-mono shadow-xs">
          <RefreshCw className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
          <span>Click to open passport</span>
        </div>
      </div>
    </div>
  );
}
