'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import useSWR from 'swr';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/components/ui/use-mobile';
import {
  Github,
  ExternalLink,
  Shield,
  Zap,
  X,
  Search,
  Filter,
  Award,
  Plane,
  Mountain,
} from 'lucide-react';
import { API_BASE_URL } from '@/lib/config';
import { safeExternalUrl } from '@/lib/safe-url';

type CategoryType = 'github';

interface HangarItem {
  id: string;
  category: CategoryType;
  name: string;
  model: string;
  classification: string;
  description: string;
  stats?: {
    stars?: number;
    forks?: number;
    watchers?: number;
    altitude?: string;
    duration?: string;
    difficulty?: string;
  };
  specifications: {
    language?: string;
    engine?: string;
    maxSpeed?: string;
    range?: string;
    location?: string;
    date?: string;
    elevation?: string;
  };
  systems: string[];
  url?: string;
  icon: string;
  color: string;
  achievements?: string[];
  order: number;
  createdAt: string;
  updatedAt: string;
}

export function AircraftHangar() {
  const [selectedItem, setSelectedItem] = useState<HangarItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSystem, setSelectedSystem] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const isMobile = useIsMobile();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const openItem = useCallback((item: HangarItem) => {
    if (typeof document !== 'undefined') {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    }
    setSelectedItem(item);
  }, []);

  const closeItem = useCallback(() => {
    setSelectedItem(null);
  }, []);

  useEffect(() => {
    if (!selectedItem) {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
      return;
    }
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem]);

  const fetcher = async (url: string): Promise<HangarItem[]> => {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch data');
    const result = await res.json();
    return result.success && result.data ? result.data.sort((a: HangarItem, b: HangarItem) => a.order - b.order) : [];
  };

  const { data: hangarItems = [], error: fetchError, isLoading: loading } = useSWR(
    // Public read — fetch the backend's public route directly.
    `${API_BASE_URL}/api/experience/projects`,
    fetcher
  );

  const error = fetchError ? 'Failed to load project data' : null;

  // Get all unique systems
  const allSystems = useMemo(() => {
    const systemSet = new Set<string>();
    hangarItems.forEach(item => {
      item.systems.forEach(system => systemSet.add(system));
    });
    return Array.from(systemSet).sort();
  }, [hangarItems]);

  // Filter items based on tab, category, search, and system filter
  const filteredItems = useMemo(() => {
    let filtered = hangarItems;

    // Search filtering
    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.systems.some(system => system.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // System filtering
    if (selectedSystem) {
      filtered = filtered.filter(item => item.systems.includes(selectedSystem));
    }

    return filtered;
  }, [hangarItems, searchQuery, selectedSystem]);

  // Display items: show 3 (mobile) or 6 (desktop) or all based on showMore
  const displayedItems = showMore ? filteredItems : filteredItems.slice(0, isMobile ? 3 : 6);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-[#476f77] text-sm font-mono">Loading aircraft hangar</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-700 text-sm font-mono">{error}</div>
      </div>
    );
  }

  if (hangarItems.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-[#476f77] text-sm font-mono">No aircraft in hangar</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex items-center gap-2 w-full md:w-auto">
        <div className="flex items-center gap-2 h-9 px-3 bg-white border border-[#0c282d]/15 rounded-lg focus-within:border-[#0891b2] transition-colors flex-1 md:flex-initial md:w-64">
          <Search className="w-4 h-4 text-[#476f77] shrink-0" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Search"
            aria-label="Search projects"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none outline-none text-[#0c282d] text-sm placeholder:text-[#476f77] w-full"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="text-[#476f77] hover:text-[#0c282d] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          aria-label="Toggle filters"
          aria-pressed={showFilters}
          className={`h-9 w-9 flex items-center justify-center rounded-lg border transition-colors duration-150 shrink-0 cursor-pointer ${
            showFilters
              ? 'bg-[#0c282d] border-[#0c282d] text-white'
              : 'bg-white border-[#0c282d]/15 text-[#2d5f68] hover:text-[#0c282d] hover:border-[#0891b2]/40'
          }`}
        >
          <Filter className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="p-4 rounded-xl bg-white border border-[#0c282d]/10 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-[#0c282d] text-sm font-medium">Filters</h4>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSystem('');
                    setShowFilters(false);
                  }}
                  aria-label="Close filters"
                  className="text-[#476f77] hover:text-[#0c282d] p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div>
                <label className="block text-[#476f77] text-xs font-mono mb-2">Technology</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSystem('')}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      selectedSystem === ''
                        ? 'bg-[#0c282d] text-white'
                        : 'bg-[#F7FBFB] border border-[#0c282d]/10 text-[#0c282d] hover:border-[#0891b2]/40'
                    }`}
                  >
                    All
                  </button>
                  {allSystems.map((system) => (
                    <button
                      key={system}
                      type="button"
                      onClick={() => setSelectedSystem(system)}
                      className={`px-3 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                        selectedSystem === system
                          ? 'bg-[#0c282d] text-white'
                          : 'bg-[#F7FBFB] border border-[#0c282d]/10 text-[#0c282d] hover:border-[#0891b2]/40'
                      }`}
                    >
                      {system}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results Count */}
      <div className="text-[#476f77] text-xs font-mono tabular-nums">
        Showing {filteredItems.length} of {hangarItems.length} projects
        {(searchQuery || selectedSystem) && (
          <span className="ml-2 text-[#0c282d]">
            {searchQuery && `· Search: "${searchQuery}"`}
            {selectedSystem && `· Tech: ${selectedSystem}`}
          </span>
        )}
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedItems.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: Math.min(index, 5) * 0.05,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <Card className="bg-white border border-[#0c282d]/10 hover:border-[#0891b2]/40 hover:-translate-y-0.5 transition-[transform,border-color] duration-150 overflow-hidden h-full shadow-xs">
              <button
                type="button"
                onClick={() => openItem(item)}
                aria-label={`View project details for ${item.name}`}
                className="w-full h-full text-left cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
              >
              <div className="px-4 py-3 border-b border-[#0c282d]/10 bg-[#F7FBFB]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center border border-[#0c282d]/10 bg-white text-[#0891b2] shrink-0">
                    <Github className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-[#476f77] font-mono truncate">
                      {item.classification}
                    </div>
                    <div className="text-xs font-mono text-[#0c282d] font-medium truncate">
                      {item.model}
                    </div>
                  </div>
                </div>
              </div>

              <CardContent className="p-4 space-y-4 bg-white">
                <div>
                  <h4 className="text-[#0c282d] font-medium text-sm mb-1.5 truncate">{item.name}</h4>
                  <p className="text-[#2d5f68] text-sm line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F7FBFB] border border-[#0c282d]/10">
                  <Shield className="w-4 h-4 text-[#0891b2] shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-[#476f77] font-mono">Onboard systems</div>
                    <div className="text-xs text-[#0c282d] font-mono truncate">
                      {item.systems.slice(0, 3).join(', ')}{item.systems.length > 3 ? ` +${item.systems.length - 3}` : ''}
                    </div>
                  </div>
                </div>
              </CardContent>
              </button>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Show More Button */}
      {filteredItems.length > (isMobile ? 3 : 6) && (
        <div className="flex justify-center mt-6">
          <Button
            onClick={() => setShowMore(!showMore)}
            variant="outline"
            className="font-mono text-xs tabular-nums"
          >
            {showMore
              ? 'Show less'
              : (() => {
                  const remaining = filteredItems.length - (isMobile ? 3 : 6);
                  return `Show ${remaining} more ${remaining === 1 ? 'project' : 'projects'}`;
                })()}
          </Button>
        </div>
      )}

      {/* Detail Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {selectedItem && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="hangar-detail-title"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 pointer-events-none"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-[#0c282d]/40 backdrop-blur-xs pointer-events-auto"
                onClick={closeItem}
              />

              <motion.div
                initial={{ scale: 0.97, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.97, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-full max-w-3xl pointer-events-auto"
              >
                <div className="relative w-full max-h-[90vh] flex flex-col rounded-2xl bg-white border border-[#0c282d]/15 shadow-xl overflow-hidden">
                  <div className="sticky top-0 px-6 py-4 border-b border-[#0c282d]/10 z-10 bg-[#F7FBFB]">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center border border-[#0c282d]/10 bg-white text-[#0891b2] shrink-0">
                          <Github className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 id="hangar-detail-title" className="text-[#0c282d] font-medium text-base mb-0.5 truncate">{selectedItem.name}</h3>
                          <p className="text-[#0e7490] text-sm truncate">{selectedItem.model}</p>
                        </div>
                      </div>

                      <button
                        ref={closeBtnRef}
                        type="button"
                        onClick={closeItem}
                        aria-label="Close details"
                        className="w-10 h-10 rounded-lg bg-white hover:bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center transition-colors shrink-0 text-[#0c282d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
                      >
                        <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#0c282d]/10 bg-[#F7FBFB] text-[#0c282d] text-xs font-mono">
                      {selectedItem.category === 'github' ? (
                        <>
                          <Github className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                          <span>GitHub project</span>
                        </>
                      ) : selectedItem.category === 'flight' ? (
                        <>
                          <Plane className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                          <span>Flight award</span>
                        </>
                      ) : (
                        <>
                          <Mountain className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                          <span>Mountain expedition</span>
                        </>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Shield className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                        <span className="text-sm font-medium text-[#0c282d]">Overview</span>
                      </div>
                      <p className="text-[#2d5f68] text-sm leading-relaxed">
                        {selectedItem.description}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                        <span className="text-sm font-medium text-[#0c282d]">
                          {selectedItem.category === 'github' ? 'Onboard systems' : 'Skills & techniques'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {selectedItem.systems.map((system, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 rounded-md border border-[#0c282d]/10 bg-[#F7FBFB] text-[#0c282d] font-mono text-xs"
                          >
                            {system}
                          </span>
                        ))}
                      </div>
                    </div>

                    {selectedItem.achievements && selectedItem.achievements.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Award className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                          <span className="text-sm font-medium text-[#0c282d]">Key achievements</span>
                        </div>
                        <ul className="space-y-2">
                          {selectedItem.achievements.map((achievement, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-[#2d5f68]">
                              <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0 bg-[#0891b2]" />
                              <span>{achievement}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {safeExternalUrl(selectedItem.url) && (
                      <a
                        href={safeExternalUrl(selectedItem.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 w-full h-11 rounded-lg bg-[#0c282d] text-white hover:bg-[#163e46] transition-colors text-sm font-medium"
                      >
                        <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                        <span>View on GitHub</span>
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
