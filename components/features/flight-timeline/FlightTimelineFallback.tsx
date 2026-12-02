'use client';

import type { MilestoneRecord } from './types';

export function FlightTimelineFallback({
  milestones,
  selectedIdx,
  onSelect,
}: {
  milestones: MilestoneRecord[];
  selectedIdx: number;
  onSelect: (idx: number) => void;
}) {
  const current = milestones[selectedIdx] || milestones[0];
  if (!current) return null;

  return (
    <div
      className="w-full h-full flex flex-col justify-between p-6 sm:p-10 relative overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, #CBEAF0 0%, #DCF2F4 45%, #EBF8F8 80%, #F7FBFB 100%)',
      }}
    >
      <div className="relative z-10 max-w-xl bg-white p-6 rounded-2xl border border-[#0c282d]/12 shadow-xs">
        <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[#0c282d]/10">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#0891b2]" aria-hidden="true" />
            <span className="font-mono text-xs font-medium text-[#0891b2] tabular-nums">
              Checkpoint {String(current.order).padStart(2, '0')}
            </span>
            <span className="font-mono text-xs text-[#476f77] tabular-nums">
              · {current.period}
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-[#F7FBFB] border border-[#0c282d]/10 font-mono text-xs text-[#0c282d]">
            {current.statusLabel}
          </span>
        </div>

        <h3 className="text-xl sm:text-2xl font-medium text-[#0c282d] mb-1">
          {current.institution}
        </h3>
        <p className="text-sm font-medium text-[#0891b2] mb-3">{current.degree}</p>
        <p className="text-sm text-[#2d5f68] leading-relaxed mb-4">
          {current.description}
        </p>

        <div className="pt-3 border-t border-[#0c282d]/8 flex items-center justify-between font-mono text-xs text-[#476f77] tabular-nums">
          <span>
            WPT-{String(current.order).padStart(2, '0')} · {current.altitudeLabel}
          </span>
          <span>
            {selectedIdx + 1} / {milestones.length}
          </span>
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto pb-1">
        {milestones.map((m, i) => {
          const isSelected = i === selectedIdx;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelect(i)}
              aria-label={`Jump to Milestone ${m.order}: ${m.institution}`}
              aria-current={isSelected ? 'step' : undefined}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-medium transition-colors duration-150 cursor-pointer tabular-nums ${
                isSelected
                  ? 'bg-[#0c282d] text-white'
                  : 'bg-white/90 text-[#2d5f68] border border-[#0c282d]/10 hover:bg-white hover:text-[#0c282d]'
              }`}
            >
              <span className={isSelected ? 'text-[#6FD4E1] mr-1.5' : 'text-[#476f77] mr-1.5'}>
                {String(m.order).padStart(2, '0')}
              </span>
              <span>{m.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
