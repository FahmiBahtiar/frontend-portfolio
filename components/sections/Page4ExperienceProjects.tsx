'use client';

import { motion } from 'motion/react';
import { CloudSun } from 'lucide-react';
import { FlightLogbook } from '@/components/features/FlightLogbook';
import { AircraftHangar } from '@/components/features/AircraftHangar';
import { motionTokens } from '@/lib/motion-tokens';

interface Page4ExperienceProjectsProps {
  onNavigate?: (sectionIndex: number) => void;
}

export function Page4ExperienceProjects({ onNavigate: _onNavigate }: Page4ExperienceProjectsProps = {}) {
  return (
    <div className="min-h-screen w-full px-6 sm:px-8 py-16 md:py-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={motionTokens.viewport}
          transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}
          className="mb-12 md:mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div>
            <p className="text-xs font-mono text-[#0e7490] mb-2">Career & builds</p>
            <h2 className="text-3xl md:text-4xl font-medium text-[#0c282d] mb-3 tracking-tight">
              Experience and projects
            </h2>
            <p className="text-[#2d5f68] text-base max-w-2xl">
              Professional work history and engineering projects
            </p>
          </div>

          <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-lg bg-white border border-[#0c282d]/10 w-fit">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span className="text-xs text-[#0c282d] font-mono">All systems operational</span>
            </div>
            <div className="w-px h-3.5 bg-[#0c282d]/15" />
            <div className="flex items-center gap-1.5">
              <CloudSun className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
              <span className="text-xs text-[#476f77] font-mono">VFR conditions</span>
            </div>
          </div>
        </motion.div>

        {/* Main Content */}
        <div className="space-y-16">
          {/* Section 1: Flight Logbook */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={motionTokens.viewport}
            transition={{ duration: motionTokens.duration.normal, delay: 0.06, ease: motionTokens.easing.smooth }}
          >
            <div className="flex items-center gap-4 mb-6">
              <h3 className="text-sm font-medium text-[#0c282d]">Experience</h3>
              <div className="flex-1 h-px bg-[#0c282d]/10" />
              <span className="text-xs font-mono text-[#476f77]">Work logbook</span>
            </div>
            <FlightLogbook />
          </motion.div>

          {/* Section 2: Aircraft Hangar */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={motionTokens.viewport}
            transition={{ duration: motionTokens.duration.normal, delay: 0.08, ease: motionTokens.easing.smooth }}
          >
            <div className="flex items-center gap-4 mb-6">
              <h3 className="text-sm font-medium text-[#0c282d]">Projects</h3>
              <div className="flex-1 h-px bg-[#0c282d]/10" />
              <span className="text-xs font-mono text-[#476f77]">Aircraft hangar</span>
            </div>
            <AircraftHangar />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
