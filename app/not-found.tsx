'use client';

import Link from 'next/link';
import { Compass, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#E2F4F3] text-[#0c282d] flex flex-col justify-center items-center px-6 py-20 text-center">
      <div className="max-w-xl mx-auto flex flex-col items-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-lg border border-[#0c282d]/10 bg-white px-3.5 py-1.5 text-xs font-mono text-[#0e7490]">
          <span className="w-2 h-2 rounded-full bg-[#0891b2]" />
          <span>Radar signal lost</span>
        </div>

        <div className="w-16 h-16 rounded-2xl bg-white border border-[#0c282d]/10 shadow-xs flex items-center justify-center text-[#0891b2] mb-6">
          <Compass className="w-7 h-7" strokeWidth={1.5} />
        </div>

        <h1 className="text-4xl sm:text-5xl font-medium text-[#0c282d] tracking-tight leading-tight mb-4">
          404 — Off radar
        </h1>

        <p className="text-base text-[#2d5f68] leading-relaxed mb-8 max-w-md">
          The coordinates you entered are outside our mapped airway corridors. Return to home base to continue.
        </p>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#0c282d] hover:bg-[#163e46] px-5 h-11 text-sm font-medium text-white transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Return to runway</span>
        </Link>
      </div>
    </div>
  );
}