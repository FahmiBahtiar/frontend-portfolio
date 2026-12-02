'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import useSWR from 'swr';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/components/ui/use-mobile';
import {
  Plane,
  MapPin,
  Clock,
  Calendar,
  Award,
  ChevronRight,
  ChevronDown,
  TrendingUp,
  Star,
  Search,
  Filter,
  X,
  Zap,
  Grid3X3,
  List,
  ChevronUp
} from 'lucide-react';
import { API_BASE_URL } from '@/lib/config';
import { getDisplayDuration, getDisplayEndDate } from '@/lib/experience/duration';

interface FlightEntry {
  id: string;
  callsign: string;
  company: string; // Main display - company/organization name
  departure: {
    roles: string[];
    highlightedRole: string;
    code: string;
    date: string;
  };
  arrival: {
    status: string;
    code: string;
    date: string;
  };
  projectName: string; // Secondary - project or department
  duration: string; // in months
  crew: string[]; // technologies
  responsibilities: string[]; // what you did there
  color: string;
  location: string;
  category: string;
  order: number;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
}

export function FlightLogbook() {
  const [selectedEntry, setSelectedEntry] = useState<FlightEntry | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'active'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTech, setSelectedTech] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [listItemsToShow, setListItemsToShow] = useState(3); // Show 3 items initially in list view
  const [showMore, setShowMore] = useState(false);
  const isMobile = useIsMobile();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const openEntry = useCallback((entry: FlightEntry) => {
    if (typeof document !== 'undefined') {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    }
    setSelectedEntry(entry);
  }, []);

  const closeEntry = useCallback(() => {
    setSelectedEntry(null);
  }, []);

  useEffect(() => {
    if (!selectedEntry) {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
      return;
    }
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedEntry(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEntry]);

  const fetcher = async (url: string): Promise<FlightEntry[]> => {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch data');
    const result = await res.json();
    return result.success && result.data ? result.data.sort((a: FlightEntry, b: FlightEntry) => a.order - b.order) : [];
  };

  const { data: flightEntries = [], error: fetchError, isLoading: loading } = useSWR(
    // Public read — fetch the backend's public route directly.
    `${API_BASE_URL}/api/experience/flights`,
    fetcher
  );

  const error = fetchError ? 'Failed to load flight data' : null;

  const resetPagination = () => {
    setListItemsToShow(3);
    setShowMore(false);
  };

  // Get all unique technologies
  const allTechnologies = useMemo(() => {
    const techSet = new Set<string>();
    flightEntries.forEach(entry => {
      entry.crew.forEach(tech => techSet.add(tech));
    });
    return Array.from(techSet).sort();
  }, [flightEntries]);

  // Filter entries based on active tab, search, and tech filter
  const filteredEntries = useMemo(() => {
    let filtered = flightEntries;

    // Tab filtering
    switch (activeTab) {
      case 'active':
        filtered = filtered.filter(entry => entry.isActive);
        break;
      default:
        break;
    }

    // Search filtering
    if (searchQuery) {
      filtered = filtered.filter(entry =>
        entry.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.departure.highlightedRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.crew.some(tech => tech.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Technology filtering
    if (selectedTech) {
      filtered = filtered.filter(entry => entry.crew.includes(selectedTech));
    }

    return filtered;
  }, [flightEntries, activeTab, searchQuery, selectedTech]);

  // Display items: show 3 (mobile) or 6 (desktop) or all based on showMore for grid view
  const displayedEntries = showMore ? filteredEntries : filteredEntries.slice(0, isMobile ? 3 : 6);

  const tabs = [
    {
      id: 'all' as const,
      label: 'All experience',
      icon: Grid3X3,
      count: flightEntries.length,
    },
    {
      id: 'active' as const,
      label: 'Active roles',
      icon: Zap,
      count: flightEntries.filter(e => e.isActive).length,
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-[#476f77] text-sm font-mono">Loading flight log</div>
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

  if (flightEntries.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-[#476f77] text-sm font-mono">No flight entries found</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    resetPagination();
                  }}
                  className={`flex items-center gap-2 h-9 px-3.5 rounded-lg border text-sm font-medium transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#0c282d] border-[#0c282d] text-white'
                      : 'bg-white border-[#0c282d]/12 text-[#2d5f68] hover:text-[#0c282d] hover:border-[#0891b2]/40'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span className="whitespace-nowrap">{tab.label}</span>
                  <span className={`px-1.5 py-0.5 rounded text-xs font-mono tabular-nums ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'bg-[#F7FBFB] text-[#476f77]'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 h-9 px-3 bg-white border border-[#0c282d]/15 rounded-lg focus-within:border-[#0891b2] transition-colors w-full md:w-56">
              <Search className="w-4 h-4 text-[#476f77] shrink-0" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Search"
                aria-label="Search experiences"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  resetPagination();
                }}
                className="bg-transparent border-none outline-none text-[#0c282d] text-sm placeholder:text-[#476f77] w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    resetPagination();
                  }}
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

            <div className="flex rounded-lg border border-[#0c282d]/15 bg-white shrink-0 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`h-8 w-8 flex items-center justify-center rounded-md transition-colors duration-150 cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#0c282d] text-white'
                    : 'text-[#476f77] hover:text-[#0c282d]'
                }`}
              >
                <Grid3X3 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                className={`h-8 w-8 flex items-center justify-center rounded-md transition-colors duration-150 cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#0c282d] text-white'
                    : 'text-[#476f77] hover:text-[#0c282d]'
                }`}
              >
                <List className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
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
                    setSelectedTech('');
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
                    onClick={() => {
                      setSelectedTech('');
                      resetPagination();
                    }}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      selectedTech === ''
                        ? 'bg-[#0c282d] text-white'
                        : 'bg-[#F7FBFB] border border-[#0c282d]/10 text-[#0c282d] hover:border-[#0891b2]/40'
                    }`}
                  >
                    All
                  </button>
                  {allTechnologies.map((tech) => (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => {
                        setSelectedTech(tech);
                        resetPagination();
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                        selectedTech === tech
                          ? 'bg-[#0c282d] text-white'
                          : 'bg-[#F7FBFB] border border-[#0c282d]/10 text-[#0c282d] hover:border-[#0891b2]/40'
                      }`}
                    >
                      {tech}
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
        Showing {filteredEntries.length} of {flightEntries.length} experiences
        {(searchQuery || selectedTech) && (
          <span className="ml-2 text-[#0c282d]">
            {searchQuery && `· Search: "${searchQuery}"`}
            {selectedTech && `· Tech: ${selectedTech}`}
          </span>
        )}
      </div>

      {/* Experience Grid/List */}
      <AnimatePresence mode="wait">
        {filteredEntries.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center py-12"
          >
            <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center mx-auto mb-3 border border-[#0c282d]/10">
              <Search className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
            </div>
            <p className="text-[#0c282d] font-medium mb-1">No experiences found</p>
            <p className="text-[#476f77] text-sm">Try adjusting your filters or search terms</p>
          </motion.div>
        ) : (
          <motion.div
            key={`${activeTab}-${viewMode}-${searchQuery}-${selectedTech}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                : 'space-y-4'
            }
          >
            {/* Grid View */}
            {viewMode === 'grid' && displayedEntries.map((entry, index) => (
              <motion.div
                key={entry.id}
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
                    onClick={() => openEntry(entry)}
                    aria-label={`View details for ${entry.company} — ${entry.departure.highlightedRole}`}
                    className="w-full h-full text-left cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
                  >
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-[#E2F4F3] border border-[#0c282d]/10">
                        <Plane className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} aria-hidden="true" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[#0c282d] font-medium text-sm truncate">{entry.company}</h4>
                        <p className="text-[#0e7490] text-xs font-medium truncate">{entry.departure.highlightedRole}</p>
                        <p className="text-[#476f77] text-xs truncate">{entry.projectName}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#476f77]" strokeWidth={1.5} />
                        <span className="text-[#2d5f68] font-mono tabular-nums">{getDisplayDuration(entry)} mo</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#476f77]" strokeWidth={1.5} />
                        <span className="text-[#2d5f68] truncate">{entry.location}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[#476f77] text-xs">{entry.arrival.status}</span>
                      {entry.isActive && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-mono shrink-0">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {entry.crew.slice(0, 4).map((tech, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md text-xs font-mono bg-[#F7FBFB] border border-[#0c282d]/10 text-[#2d5f68] max-w-full truncate"
                        >
                          {tech}
                        </span>
                      ))}
                      {entry.crew.length > 4 && (
                        <span className="text-[#476f77] text-xs font-mono tabular-nums self-center">+{entry.crew.length - 4}</span>
                      )}
                    </div>
                  </CardContent>
                  </button>
                </Card>
              </motion.div>
            ))}

            {/* Show More Button for Grid View */}
            {viewMode === 'grid' && filteredEntries.length > (isMobile ? 3 : 6) && (
              <div className="col-span-1 md:col-span-2 lg:col-span-3 col-span-full flex justify-center pt-4 w-full">
                <Button
                  onClick={() => setShowMore(!showMore)}
                  variant="outline"
                  className="font-mono text-xs"
                >
                  {showMore ? (
                    <>
                      <ChevronUp className="w-4 h-4 mr-1.5 text-[#0891b2]" strokeWidth={1.5} />
                      <span>Show less</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 mr-1.5 text-[#0891b2]" strokeWidth={1.5} />
                      <span className="tabular-nums">
                        {(() => {
                          const remaining = filteredEntries.length - (isMobile ? 3 : 6);
                          return `Show ${remaining} more ${remaining === 1 ? 'experience' : 'experiences'}`;
                        })()}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* List View */}
            {viewMode === 'list' && (
              <>
                {filteredEntries.slice(0, listItemsToShow).map((entry, index) => (
                  <motion.div
                    key={entry.id || index}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: Math.min(index, 5) * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                  <Card
                    className="bg-white border border-[#0c282d]/10 hover:border-[#0891b2]/40 hover:-translate-y-0.5 transition-[transform,border-color] duration-150 overflow-hidden shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => openEntry(entry)}
                      aria-label={`View details for ${entry.company} — ${entry.departure.highlightedRole}`}
                      className="w-full text-left cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
                    >
                    <div className="px-5 py-4 border-b border-[#0c282d]/10 bg-white">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center border border-[#0c282d]/10 bg-[#E2F4F3] shrink-0">
                              <Plane className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-[#0c282d] font-medium text-base truncate">{entry.company}</h4>
                              <div className="flex items-center gap-2">
                                <p className="text-[#476f77] text-sm truncate">{entry.projectName}</p>
                                {entry.isActive && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono shrink-0">
                                    Active
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs">
                            <div className="flex-1 min-w-0 flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[#0891b2] shrink-0" strokeWidth={1.5} />
                              <span className="text-[#0c282d] font-mono truncate">{entry.departure.code}</span>
                              <span className="text-[#476f77] truncate">{entry.departure.highlightedRole}</span>
                            </div>

                            <ChevronRight className="w-4 h-4 text-[#0891b2] shrink-0" strokeWidth={1.5} />

                            <div className="flex-1 min-w-0 flex items-center gap-2 justify-end">
                              <span className="text-[#476f77] truncate">{entry.arrival.status}</span>
                              <span className="text-[#0c282d] font-mono truncate">{entry.arrival.code}</span>
                              <MapPin className="w-3.5 h-3.5 text-[#0891b2] shrink-0" strokeWidth={1.5} />
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          <div className="px-3 py-2 rounded-lg border border-[#0c282d]/10 bg-[#F7FBFB] text-center">
                            <div className="text-xs text-[#476f77] font-mono mb-0.5">Duration</div>
                            <div className="font-mono font-medium tabular-nums text-sm text-[#0e7490]">
                              {getDisplayDuration(entry)} mo
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        <div className="flex items-center gap-2 text-xs">
                          <Calendar className="w-3.5 h-3.5 text-[#0891b2] shrink-0" strokeWidth={1.5} />
                          <div className="min-w-0">
                            <div className="text-[#476f77]">Start date</div>
                            <div className="text-[#0c282d] font-mono tabular-nums truncate">
                              {entry.departure.date ? new Date(entry.departure.date).toLocaleDateString('en-US', {
                                month: 'short',
                                year: 'numeric'
                              }) : 'N/A'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <Calendar className="w-3.5 h-3.5 text-[#0891b2] shrink-0" strokeWidth={1.5} />
                          <div className="min-w-0">
                            <div className="text-[#476f77]">End date</div>
                            <div className="text-[#0c282d] font-mono tabular-nums truncate">
                              {getDisplayEndDate(entry.arrival, entry.isActive)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <Award className="w-3.5 h-3.5 text-[#0891b2] shrink-0" strokeWidth={1.5} />
                          <div className="min-w-0">
                            <div className="text-[#476f77]">Status</div>
                            <div className="text-[#0c282d] font-mono truncate">{entry.arrival.status}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <MapPin className="w-3.5 h-3.5 text-[#0891b2] shrink-0" strokeWidth={1.5} />
                          <div className="min-w-0">
                            <div className="text-[#476f77]">Location</div>
                            <div className="text-[#0c282d] font-mono truncate">{entry.location}</div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {entry.crew.slice(0, 6).map((member, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-md border text-xs font-mono bg-[#F7FBFB] border-[#0c282d]/10 text-[#2d5f68]"
                          >
                            {member}
                          </span>
                        ))}
                        {entry.crew.length > 6 && (
                          <span className="text-[#476f77] text-xs font-mono tabular-nums self-center">+{entry.crew.length - 6} more</span>
                        )}
                      </div>
                    </div>
                    </button>
                  </Card>
                  </motion.div>
                ))}

                {filteredEntries.length > 3 && viewMode === 'list' && (
                  <div className="flex justify-center pt-4 w-full">
                    {listItemsToShow < filteredEntries.length ? (
                      <Button
                        onClick={() => setListItemsToShow(prev => Math.min(prev + 3, filteredEntries.length))}
                        variant="outline"
                        className="font-mono text-xs"
                      >
                        <ChevronDown className="w-4 h-4 mr-1.5 text-[#0891b2]" strokeWidth={1.5} />
                        <span className="tabular-nums">Show more ({filteredEntries.length - listItemsToShow} remaining)</span>
                      </Button>
                    ) : (
                      <Button
                        onClick={() => setListItemsToShow(3)}
                        variant="outline"
                        className="font-mono text-xs"
                      >
                        <ChevronUp className="w-4 h-4 mr-1.5 text-[#0891b2]" strokeWidth={1.5} />
                        <span>Show less</span>
                      </Button>
                    )}
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {selectedEntry && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="flight-detail-title"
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
                onClick={closeEntry}
              />

              <motion.div
                initial={{ scale: 0.97, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.97, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="relative max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-white border border-[#0c282d]/15 rounded-2xl pointer-events-auto shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                {selectedEntry && (
                  <div className="p-6">
                    {(() => {
                      const entry = selectedEntry;

                      return (
                        <>
                          <div className="flex items-start justify-between mb-6">
                            <div className="flex items-start gap-4">
                              <div className="w-11 h-11 rounded-xl flex items-center justify-center border border-[#0c282d]/10 bg-[#E2F4F3] shrink-0">
                                <Plane className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} aria-hidden="true" />
                              </div>
                              <div>
                                <h3 id="flight-detail-title" className="text-[#0c282d] text-xl font-medium">{entry.company}</h3>
                                <p className="text-[#0e7490] text-sm font-medium">{entry.departure.highlightedRole}</p>
                                <p className="text-[#476f77] text-sm">{entry.projectName}</p>
                              </div>
                            </div>
                            <button
                              ref={closeBtnRef}
                              type="button"
                              onClick={closeEntry}
                              aria-label="Close details"
                              className="w-10 h-10 rounded-lg border border-[#0c282d]/10 hover:bg-[#F7FBFB] text-[#476f77] hover:text-[#0c282d] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
                            >
                              <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                            </button>
                          </div>

                          <div className="space-y-6">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              <div className="p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
                                <div className="text-[#476f77] text-xs font-mono mb-1">Duration</div>
                                <div className="text-[#0c282d] font-mono font-medium tabular-nums">{getDisplayDuration(entry)} mo</div>
                              </div>
                              <div className="p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
                                <div className="text-[#476f77] text-xs font-mono mb-1">Status</div>
                                <div className="text-[#0c282d] font-medium text-sm">{entry.arrival.status}</div>
                              </div>
                              <div className="p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
                                <div className="text-[#476f77] text-xs font-mono mb-1">Location</div>
                                <div className="text-[#0c282d] font-medium text-sm">{entry.location}</div>
                              </div>
                              <div className="p-3 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
                                <div className="text-[#476f77] text-xs font-mono mb-1">Start date</div>
                                <div className="text-[#0c282d] font-mono font-medium tabular-nums text-sm">
                                  {entry.departure.date ? new Date(entry.departure.date).toLocaleDateString('en-US', {
                                    month: 'short',
                                    year: 'numeric'
                                  }) : 'N/A'}
                                </div>
                              </div>
                            </div>

                            <div>
                              <h4 className="text-[#0c282d] text-sm font-medium mb-3">
                                Technologies used
                              </h4>
                              <div className="flex flex-wrap gap-2">
                                {entry.crew.map((tech, idx) => (
                                  <span
                                    key={idx}
                                    className="px-3 py-1 rounded-md border text-xs font-mono bg-[#F7FBFB] border-[#0c282d]/10 text-[#0c282d]"
                                  >
                                    {tech}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {entry.departure.roles && entry.departure.roles.length > 0 && (
                              <div>
                                <h4 className="text-[#0c282d] text-sm font-medium mb-3">
                                  Roles & responsibilities
                                </h4>
                                <div className="space-y-2">
                                  {entry.departure.roles.map((role, idx) => (
                                    <div key={idx} className="flex items-center gap-2.5">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#0891b2] shrink-0" />
                                      <span className={`text-sm ${role === entry.departure.highlightedRole ? 'text-[#0c282d] font-medium' : 'text-[#2d5f68]'}`}>
                                        {role}
                                      </span>
                                      {role === entry.departure.highlightedRole && (
                                        <Star className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {entry.responsibilities && entry.responsibilities.length > 0 && (
                              <div>
                                <h4 className="text-[#0c282d] text-sm font-medium mb-3">
                                  Key achievements
                                </h4>
                                <ul className="space-y-2">
                                  {entry.responsibilities.map((responsibility, idx) => (
                                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[#2d5f68]">
                                      <Award className="w-4 h-4 shrink-0 mt-0.5 text-[#0891b2]" strokeWidth={1.5} />
                                      <span>{responsibility}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      , document.body)}

      {/* Career Summary */}
      <div className="mt-8 p-6 rounded-2xl bg-white border border-[#0c282d]/10 shadow-xs">
        <div className="flex items-center gap-2.5 mb-4">
          <TrendingUp className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
          <h4 className="text-[#0c282d] font-medium text-base">Career summary</h4>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
            <div className="text-2xl text-[#0c282d] mb-1 font-mono font-medium tabular-nums">
              {flightEntries.reduce((sum, entry) => sum + parseInt(getDisplayDuration(entry) || '0', 10), 0)}+
            </div>
            <div className="text-xs text-[#476f77] font-mono">Total months</div>
          </div>

          <div className="p-4 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
            <div className="text-2xl text-[#0c282d] mb-1 font-mono font-medium tabular-nums">{flightEntries.length}</div>
            <div className="text-xs text-[#476f77] font-mono">Total roles</div>
          </div>

          <div className="p-4 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
            <div className="text-2xl text-[#0c282d] mb-1 font-mono font-medium tabular-nums">
              {flightEntries.reduce((sum, entry) => sum + entry.crew.length, 0)}
            </div>
            <div className="text-xs text-[#476f77] font-mono">Tech mastered</div>
          </div>

          <div className="p-4 rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10">
            <div className="text-2xl text-[#0c282d] mb-1 font-mono font-medium tabular-nums">
              {flightEntries.filter(e => e.isActive).length}
            </div>
            <div className="text-xs text-[#476f77] font-mono">Active roles</div>
          </div>
        </div>
      </div>
    </div>
  );
}