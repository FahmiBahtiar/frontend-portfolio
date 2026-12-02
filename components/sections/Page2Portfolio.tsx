'use client';

import { motion } from 'motion/react';
import useSWR from 'swr';
import {
  Code2,
  Plane,
  Mountain,
  GraduationCap,
  Briefcase,
  Trophy,
  Target,
  Heart,
  Code,
  AlertTriangle,
  FileText,
  type LucideIcon,
} from 'lucide-react';
import { LanyardCard } from '@/components/features/LanyardCard';
import { AboutService } from '@/lib/services/about';
import { Passion } from '@/lib/types/admin';
import { Card, CardContent } from '@/components/ui/card';
import { motionTokens } from '@/lib/motion-tokens';

interface Page2PortfolioProps {
  onNavigate?: (sectionIndex: number) => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function Page2Portfolio({ onNavigate: _onNavigate }: Page2PortfolioProps = {}) {
  const { data: passions = [], isLoading: passionsLoading, error: passionsError } = useSWR(
    'passions',
    () => AboutService.getPassions()
  );
  const { data: highlights = [], isLoading: highlightsLoading, error: highlightsError } = useSWR(
    'highlights',
    () => AboutService.getHighlights()
  );

  const loading = (passionsLoading || highlightsLoading) && passions.length === 0;
  const error = passionsError || highlightsError ? 'Unable to load portfolio data' : null;

  const getIcon = (iconName: string): LucideIcon => {
    const iconMap: Record<string, LucideIcon> = {
      Code, Code2, Plane, Mountain, GraduationCap, Briefcase, Trophy, Target, Heart,
    };
    return iconMap[iconName] || Code;
  };

  const getStatsData = (passion: Passion) => {
    if (passion.stats) return passion.stats;
    if (passion.statsLabel && passion.statsValue) {
      return { label: passion.statsLabel, value: passion.statsValue };
    }
    return { label: 'Stats', value: 'N/A' };
  };

  return (
    <div className="relative min-h-screen w-full px-6 sm:px-8 py-16 md:py-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={motionTokens.viewport}
          transition={{ duration: 0.4, ease: EASE }}
          className="mb-12 md:mb-16"
        >
          <p className="text-xs font-mono text-[#0e7490] mb-2">Identity & background</p>
          <h2 className="text-3xl md:text-4xl font-medium text-[#0c282d] tracking-tight mb-3">
            About me
          </h2>
          <p className="text-[#2d5f68] max-w-2xl text-base">
            Click the passport card to inspect biographical details
          </p>
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <div className="inline-block w-6 h-6 border-2 border-[#0891b2] border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-[#476f77] text-sm font-mono">Loading portfolio data</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center max-w-md">
              <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-5 h-5 text-red-600" strokeWidth={1.5} />
              </div>
              <p className="text-red-700 text-sm font-mono">{error}</p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && passions.length === 0 && highlights.length === 0 && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center max-w-md">
              <FileText className="w-8 h-8 text-[#476f77] mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-[#476f77] text-sm font-mono">No portfolio data available</p>
            </div>
          </div>
        )}

        {/* Main Content */}
        {!loading && !error && (passions.length > 0 || highlights.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-x-12 lg:gap-y-6 items-stretch">
            {/* Left Side - Passport Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={motionTokens.viewport}
              transition={{ duration: 0.4, delay: 0.06, ease: EASE }}
              className="flex"
            >
              <div className="w-full h-full rounded-2xl border border-[#0c282d]/10 bg-white/80 p-4 sm:p-6 shadow-xs flex flex-col">
                <LanyardCard />
              </div>
            </motion.div>

            {/* Right Side - Highlights & Passions */}
            <div className="flex flex-col gap-6 h-full">
              {/* Highlights */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={motionTokens.viewport}
                transition={{ duration: 0.4, delay: 0.12, ease: EASE }}
                className="rounded-2xl border border-[#0c282d]/10 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center gap-4 mb-4">
                  <h3 className="text-sm font-medium text-[#0c282d]">Highlights</h3>
                  <div className="flex-1 h-px bg-[#0c282d]/10" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {highlights.map((item, index) => {
                    const Icon = getIcon(item.icon);
                    return (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={motionTokens.viewport}
                        transition={{ duration: 0.32, delay: index * 0.05, ease: EASE }}
                      >
                        <Card className="h-full border border-[#0c282d]/10 bg-[#F7FBFB] shadow-none hover:border-[#0891b2]/40 hover:-translate-y-0.5 transition-[transform,border-color] duration-150">
                          <CardContent className="p-4 flex flex-col items-start">
                            <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-[#0c282d]/10 bg-white text-[#0891b2]">
                              <Icon className="w-4 h-4" strokeWidth={1.5} />
                            </div>
                            <p className="text-[#476f77] text-xs font-mono mb-0.5">{item.label}</p>
                            <p className="text-[#0c282d] text-base sm:text-lg font-medium tabular-nums">{item.value}</p>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>

              {/* Three Passions */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={motionTokens.viewport}
                transition={{ duration: 0.4, delay: 0.16, ease: EASE }}
                className="rounded-2xl border border-[#0c282d]/10 bg-white p-5 shadow-xs flex-1 flex flex-col justify-between"
              >
                <div className="flex items-center gap-4 mb-4">
                  <h3 className="text-sm font-medium text-[#0c282d]">Three passions</h3>
                  <div className="flex-1 h-px bg-[#0c282d]/10" />
                </div>

                <div className="space-y-3">
                  {passions.map((passion, index) => {
                    const Icon = getIcon(passion.icon);
                    const statsData = getStatsData(passion);

                    return (
                      <motion.div
                        key={passion.title}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={motionTokens.viewport}
                        transition={{ duration: 0.32, delay: index * 0.06, ease: EASE }}
                      >
                        <Card className="border border-[#0c282d]/10 bg-[#F7FBFB] shadow-none hover:border-[#0891b2]/40 hover:-translate-y-0.5 transition-[transform,border-color] duration-150">
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3.5">
                              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-[#0c282d]/10 bg-white text-[#0891b2]">
                                <Icon className="w-4 h-4" strokeWidth={1.5} />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1">
                                  <h4 className="text-[#0c282d] font-medium text-sm sm:text-base leading-snug">
                                    {passion.title}
                                  </h4>
                                  <div className="flex items-baseline gap-1.5 shrink-0">
                                    <span className="font-mono font-medium text-sm tabular-nums text-[#0e7490]">
                                      {statsData.value}
                                    </span>
                                    <span className="text-[#476f77] text-xs font-mono">
                                      {statsData.label}
                                    </span>
                                  </div>
                                </div>
                                <p className="text-[#2d5f68] text-xs sm:text-sm leading-relaxed">
                                  {passion.description}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
