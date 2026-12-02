'use client';

import { memo } from 'react';
import { ChevronLeft, ChevronRight, Camera, MapPin, Calendar, Compass, ArrowUp } from 'lucide-react';

interface FlightDataCardProps {
  onPaginate: (direction: number) => void;
  photoData?: {
    location: string;
    coordinates: string;
    altitude: string;
    date: string;
    camera: string;
    heading: string;
  };
}

export const FlightDataCard = memo(function FlightDataCard({
  onPaginate,
  photoData,
}: FlightDataCardProps) {
  if (!photoData) return null;
  return (
    <div className="w-full max-w-4xl mx-auto px-4">
      <div className="rounded-2xl bg-white border border-[#0c282d]/10 overflow-hidden shadow-sm">
        <div className="p-4 md:p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <button
              type="button"
              onClick={() => onPaginate(-1)}
              aria-label="Previous mission"
              className="flex items-center justify-center gap-2 min-w-11 h-11 px-3.5 rounded-lg bg-white hover:bg-[#F7FBFB] border border-[#0c282d]/15 text-[#0c282d] text-xs font-mono font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
            >
              <ChevronLeft className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden md:inline">Previous</span>
            </button>

            <div className="text-center min-w-0">
              <div className="text-xs text-[#476f77] font-mono">Mission data</div>
              <div className="text-[#0c282d] text-sm md:text-base font-medium truncate">{photoData.location}</div>
            </div>

            <button
              type="button"
              onClick={() => onPaginate(1)}
              aria-label="Next mission"
              className="flex items-center justify-center gap-2 min-w-11 h-11 px-3.5 rounded-lg bg-white hover:bg-[#F7FBFB] border border-[#0c282d]/15 text-[#0c282d] text-xs font-mono font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
            >
              <span className="hidden md:inline">Next</span>
              <ChevronRight className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
              <div className="flex items-center gap-1.5 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
                <span className="text-xs text-[#476f77] font-mono">GPS</span>
              </div>
              <div className="text-[#0c282d] font-mono text-xs md:text-sm font-medium tabular-nums">{photoData.coordinates}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
              <div className="flex items-center gap-1.5 mb-1.5">
                <ArrowUp className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
                <span className="text-xs text-[#476f77] font-mono">Altitude</span>
              </div>
              <div className="text-[#0c282d] font-mono text-xs md:text-sm font-medium tabular-nums">{photoData.altitude}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Compass className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
                <span className="text-xs text-[#476f77] font-mono">Heading</span>
              </div>
              <div className="text-[#0c282d] font-mono text-xs md:text-sm font-medium tabular-nums">{photoData.heading}</div>
            </div>

            <div className="p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
                <span className="text-xs text-[#476f77] font-mono">Date</span>
              </div>
              <div className="text-[#0c282d] font-mono text-xs md:text-sm font-medium tabular-nums">{photoData.date}</div>
            </div>
          </div>

          <div className="mt-3 p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
              <span className="text-xs text-[#476f77] font-mono">Camera</span>
              <span className="text-[#0c282d] font-mono text-xs md:text-sm font-medium">{photoData.camera}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
