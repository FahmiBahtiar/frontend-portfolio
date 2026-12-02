'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Image from 'next/image';
import useSWR, { mutate } from 'swr';
import { GraduationCap, Award, Code2, Plane, Mountain, Calendar, MapPin, Trophy, Star, CheckCircle2, ExternalLink, Loader2, X, ChevronLeft, FileText, BookOpen, Users, type LucideIcon } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import dynamic from 'next/dynamic';
import { EducationService } from '@/lib/services/education';
import { Achievement } from '@/lib/types/admin';
import { JourneyScrollStory } from '@/components/features/JourneyScrollStory';
import { useIsMobile } from '@/components/ui/use-mobile';
import { safeExternalUrl } from '@/lib/safe-url';
import { motionTokens } from '@/lib/motion-tokens';

// WebGL (three.js / R3F) interactive 3D paper flight journey
// with low-poly origami paper airplane, paper clouds, and in-sky story milestones.
const ItomPaperFlightTimeline = dynamic(
  () =>
    import('@/components/features/ItomPaperFlightTimeline').then((m) => ({
      default: m.ItomPaperFlightTimeline,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[640px] rounded-2xl border border-[#0c282d]/12 bg-white/80 flex items-center justify-center font-mono text-xs text-[#476f77]">
        Loading 3D sky timeline
      </div>
    ),
  },
);

interface Page3EducationProps {
  onNavigate?: (sectionIndex: number) => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

function formatMetricLabel(key: string): string {
  const spaced = key.replace(/_/g, ' ').trim();
  if (!spaced) return '';
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function Page3Education(_props: Page3EducationProps = {}) {
  const isMobile = useIsMobile();
  const [selectedAchievement, setSelectedAchievement] = useState<{
    category: string;
    achievementId: string;
  } | null>(null);

  // SWR for data fetching directly from backend API
  const { data: educationRecords = [], isLoading: isEduLoading, error: eduError } = useSWR(
    'educationRecords',
    () => EducationService.getEducationRecords()
  );

  const { data: achievements = [], isLoading: isAchLoading, error: achError } = useSWR(
    'achievementsData',
    () => EducationService.getAchievements()
  );

  const { data: publications = [] } = useSWR(
    'publicationsData',
    () => EducationService.getPublications()
  );

  const loading = (isEduLoading || isAchLoading) && educationRecords.length === 0;
  const error =
    (eduError || achError) && educationRecords.length === 0 && achievements.length === 0
      ? 'Failed to load education data'
      : null;

  // Listen for data updates from admin panel via local storage
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'achievements_updated') {
        mutate('achievementsData');
      }
      if (e.key === 'publications_updated') {
        mutate('publicationsData');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Group achievements by category and sort by order
  const achievementsByCategory = achievements.reduce((acc, achievement) => {
    if (!acc[achievement.category]) {
      acc[achievement.category] = [];
    }
    acc[achievement.category].push(achievement);
    return acc;
  }, {} as Record<string, Achievement[]>);

  // Sort achievements within each category by order
  Object.keys(achievementsByCategory).forEach(category => {
    achievementsByCategory[category].sort((a, b) => (a.order || 0) - (b.order || 0));
  });

  // Icon mapping function
  const getIcon = (iconName: string) => {
    const iconMap: Record<string, LucideIcon> = {
      Code2, Plane, Mountain, Award, Trophy, Star, GraduationCap, Calendar, MapPin, CheckCircle2, ExternalLink,
    };
    return iconMap[iconName] || Award;
  };

  const achievementCategories = [
    {
      id: 'developer',
      label: 'Developer',
      icon: Code2,
      achievements: achievementsByCategory.developer || [],
    },
    {
      id: 'aviation',
      label: 'Aviation',
      icon: Plane,
      achievements: achievementsByCategory.aviation || [],
    },
    {
      id: 'mountaineering',
      label: 'Mountaineering',
      icon: Mountain,
      achievements: achievementsByCategory.mountaineering || [],
    },
  ];

  const getSelectedAchievementDetail = () => {
    if (!selectedAchievement) return null;
    const category = achievementCategories.find((c) => c.id === selectedAchievement.category);
    if (!category) return null;
    const achievement = category.achievements.find((a) => a.id === selectedAchievement.achievementId);
    if (!achievement) return null;
    return {
      achievement,
      category,
    };
  };

  const openSafeUrl = (rawUrl?: string) => {
    const safe = safeExternalUrl(rawUrl);
    if (safe) {
      window.open(safe, '_blank', 'noopener,noreferrer');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full px-6 sm:px-8 py-16 md:py-24 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-6 h-6 mx-auto animate-spin text-[#0891b2] mb-3" strokeWidth={1.5} />
          <p className="text-[#476f77] text-sm font-mono">Loading education records</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen w-full px-6 sm:px-8 py-16 md:py-24 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-4">
            <X className="w-5 h-5 text-red-600" strokeWidth={1.5} />
          </div>
          <p className="text-red-700 mb-4 text-sm font-mono">{error}</p>
          <Button
            variant="outline"
            onClick={() => {
              mutate('educationRecords');
              mutate('achievementsData');
              mutate('publicationsData');
            }}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full px-6 sm:px-8 py-16 md:py-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={motionTokens.viewport}
          transition={{ duration: 0.4, ease: EASE }}
          className="mb-12 md:mb-16"
        >
          <p className="text-xs font-mono text-[#0e7490] mb-2">Academic & credentials</p>
          <h2 className="text-3xl md:text-4xl font-medium text-[#0c282d] mb-3 tracking-tight">
            Education and achievement
          </h2>
          <p className="text-[#2d5f68] max-w-2xl text-base">
            Academic journey and certifications across development, aviation, and mountaineering
          </p>
        </motion.div>

        {/* Journey Flight Timeline */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={motionTokens.viewport}
          transition={{ duration: 0.4, delay: 0.06, ease: EASE }}
          className="mb-16 scroll-mt-24"
        >
          <div className="flex items-center gap-4 mb-6">
            <h3 className="text-sm font-medium text-[#0c282d]">Journey flight timeline</h3>
            <div className="flex-1 h-px bg-[#0c282d]/10" />
            <span className="text-[#476f77] font-mono text-xs hidden sm:block tabular-nums">
              3D sky odyssey · 2010 to now
            </span>
          </div>

          {/* Desktop 3D Canvas Flight Odyssey */}
          <div className="hidden md:block">
            {!isMobile && <ItomPaperFlightTimeline educationRecords={educationRecords} />}
          </div>

          {/* Mobile Card Scroll Story */}
          <div className="block md:hidden">
            <Card className="bg-white border border-[#0c282d]/10 mb-4 overflow-hidden shadow-xs">
              <CardContent className="p-4 bg-[#F7FBFB]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white border border-[#0c282d]/10 flex items-center justify-center shrink-0 text-[#0891b2]">
                    <MapPin className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-[#0c282d] text-sm font-medium mb-0.5">
                      Scroll to explore
                    </p>
                    <p className="text-[#476f77] text-xs font-mono">
                      Milestones reveal as you scroll
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-[#0c282d]/10 bg-white overflow-hidden shadow-xs rounded-2xl">
              <CardContent className="p-5 sm:p-8">
                <JourneyScrollStory educationRecords={educationRecords} />
              </CardContent>
            </Card>
          </div>
        </motion.div>

        {/* Achievements Section */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={motionTokens.viewport}
          transition={{ duration: 0.4, ease: EASE }}
        >
          <div className="flex items-center gap-4 mb-6">
            <h3 className="text-sm font-medium text-[#0c282d]">Certifications</h3>
            <div className="flex-1 h-px bg-[#0c282d]/10" />
          </div>

          <Accordion type="single" collapsible className="space-y-4">
            {achievementCategories.map((category, catIdx) => {
              const CategoryIcon = category.icon;

              return (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={motionTokens.viewport}
                  transition={{ duration: 0.35, delay: catIdx * 0.06, ease: EASE }}
                >
                <Card className="overflow-hidden border border-[#0c282d]/10 bg-white hover:border-[#0891b2]/40 shadow-xs transition-colors duration-150 rounded-2xl">
                  <AccordionItem value={category.id} className="border-0">
                    <AccordionTrigger className="px-6 py-5 hover:no-underline group cursor-pointer">
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-4">
                          <div className="w-11 h-11 rounded-xl bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2] shrink-0">
                            <CategoryIcon className="w-5 h-5" strokeWidth={1.5} />
                          </div>
                          <div className="text-left">
                            <span className="block text-[#0c282d] font-medium text-base mb-0.5">{category.label}</span>
                            <p className="text-[#476f77] text-xs font-mono tabular-nums">
                              {category.achievements.length} {category.achievements.length === 1 ? 'record' : 'records'}
                            </p>
                          </div>
                        </div>
                        <div className="px-2.5 py-0.5 rounded-md bg-[#F7FBFB] border border-[#0c282d]/10 text-[#0c282d] font-mono text-xs font-medium tabular-nums">
                          {category.achievements.length}
                        </div>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent className="px-6 pb-6 border-t border-[#0c282d]/10">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6">
                        {/* Left: Achievement List */}
                        <div className={`lg:col-span-1 lg:h-[600px] overflow-hidden flex-col ${selectedAchievement?.category === category.id ? 'hidden lg:flex' : 'flex'}`}>
                          <div className="flex-1 overflow-y-auto pr-2 space-y-2.5 custom-scrollbar">
                            {category.achievements.map((achievement) => {
                              const isSelected = selectedAchievement?.category === category.id && selectedAchievement?.achievementId === achievement.id;

                              return (
                                <button
                                  key={achievement.id}
                                  type="button"
                                  onClick={() => setSelectedAchievement({ category: category.id, achievementId: achievement.id })}
                                  className={`w-full p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${isSelected
                                      ? 'bg-[#E2F4F3]/70 border-[#0891b2]/40'
                                      : 'bg-[#F7FBFB] border-[#0c282d]/10 hover:border-[#0891b2]/40'
                                    }`}
                                >
                                  <div className="flex items-start gap-3">
                                    <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-[#0c282d]/10 bg-white text-[#0891b2]">
                                      {(() => {
                                        const AchievementIcon = getIcon(achievement.icon);
                                        return <AchievementIcon className="w-4 h-4" strokeWidth={1.5} />;
                                      })()}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium text-sm mb-1 line-clamp-2 text-[#0c282d]">
                                        {achievement.title}
                                      </p>
                                      <div className="flex items-center gap-2">
                                        <p className="text-[#476f77] text-xs font-mono truncate">{achievement.issuer}</p>
                                        {achievement.certificateUrl && (achievement.certificateUrl.toLowerCase().endsWith('.pdf') || achievement.certificateUrl.includes('.pdf?')) && (
                                          <span className="px-1.5 py-0.5 rounded bg-white border border-[#0c282d]/10 text-[#0e7490] font-mono text-[10px] font-medium shrink-0">
                                            PDF
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Right: Detail Preview */}
                        <div className={`lg:col-span-2 min-h-[500px] lg:h-[600px] flex-col ${selectedAchievement?.category === category.id ? 'flex' : 'hidden lg:flex'}`}>
                          <AnimatePresence mode="wait">
                            {selectedAchievement?.category === category.id ? (
                              <motion.div
                                key={`${category.id}-${selectedAchievement.achievementId}`}
                                initial={{ opacity: 0, x: 12 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -12 }}
                                transition={{ duration: 0.2, ease: EASE }}
                                className="w-full h-full rounded-xl bg-[#F7FBFB] border border-[#0c282d]/10 p-6 flex flex-col relative overflow-hidden"
                              >
                                <div className="relative flex-1 flex flex-col">
                                  {/* Mobile Back Button */}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAchievement(null)}
                                    className="lg:hidden flex items-center gap-2 text-sm text-[#0c282d] hover:text-[#0891b2] mb-5 w-fit transition-colors font-medium cursor-pointer"
                                  >
                                    <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center border border-[#0c282d]/10">
                                      <ChevronLeft className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                                    </div>
                                    <span>Back to list</span>
                                  </button>

                                  {(() => {
                                    const certUrl = getSelectedAchievementDetail()?.achievement.certificateUrl;
                                    if (!certUrl) return null;

                                    const isPdf = Boolean(certUrl.toLowerCase().endsWith('.pdf') || certUrl.includes('.pdf?'));
                                    const isCloudinaryPdf = isPdf && Boolean(certUrl.includes('res.cloudinary.com'));
                                    const displayImageSrc = isCloudinaryPdf ? certUrl.replace(/\.pdf(\?.*)?$/i, '.jpg$1') : certUrl;

                                    return (
                                      <>
                                        <div className="flex-1 relative mb-6 min-h-[300px]">
                                          {isPdf && !isCloudinaryPdf ? (
                                            <div className="w-full h-full min-h-[300px] rounded-lg overflow-hidden border border-[#0c282d]/10 bg-white">
                                              <object
                                                data={`${certUrl}#toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                                                type="application/pdf"
                                                className="w-full h-full min-h-[300px] rounded-lg"
                                              >
                                                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                                                  <FileText className="w-8 h-8 text-[#0891b2] mb-3" strokeWidth={1.5} />
                                                  <p className="font-medium text-[#0c282d] text-sm mb-1">PDF certificate</p>
                                                  <p className="text-xs text-[#476f77]">Open or verify the certificate document below</p>
                                                </div>
                                              </object>
                                            </div>
                                          ) : (
                                            <div className="relative w-full h-full min-h-[300px]">
                                              <Image
                                                src={displayImageSrc}
                                                alt={`Certificate: ${getSelectedAchievementDetail()?.achievement.title ?? 'achievement'}`}
                                                fill
                                                className="object-contain rounded-lg"
                                              />
                                            </div>
                                          )}
                                        </div>

                                        <div className="flex items-center justify-center gap-3 mt-auto flex-wrap">
                                          {isPdf && (
                                            <Button
                                              variant="outline"
                                              onClick={() => openSafeUrl(certUrl)}
                                            >
                                              <FileText className="w-4 h-4 mr-2 text-[#0891b2]" strokeWidth={1.5} />
                                              Open PDF certificate
                                            </Button>
                                          )}

                                          {getSelectedAchievementDetail()?.achievement.credentialUrl && (
                                            <Button
                                              variant="outline"
                                              onClick={() => openSafeUrl(getSelectedAchievementDetail()?.achievement.credentialUrl)}
                                            >
                                              <ExternalLink className="w-4 h-4 mr-2 text-[#0891b2]" strokeWidth={1.5} />
                                              Verify credential
                                            </Button>
                                          )}
                                        </div>
                                      </>
                                    );
                                  })() || (
                                    <div className="flex-1 flex flex-col items-center justify-center text-center">
                                      <div className="w-16 h-16 rounded-2xl bg-white border border-[#0c282d]/10 flex items-center justify-center mb-6 text-[#0891b2]">
                                        <Award className="w-7 h-7" strokeWidth={1.5} />
                                      </div>
                                      <h3 className="text-xl font-medium text-[#0c282d] mb-2">
                                        {getSelectedAchievementDetail()?.achievement.title}
                                      </h3>
                                      <p className="text-[#0e7490] text-sm mb-6 font-medium">
                                        {getSelectedAchievementDetail()?.achievement.issuer}
                                      </p>
                                      <div className="flex items-center gap-6 text-xs font-mono text-[#476f77] tabular-nums">
                                        <div className="flex items-center gap-2">
                                          <Calendar className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                                          <span>{getSelectedAchievementDetail()?.achievement.date}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <Trophy className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                                          <span>Certified</span>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            ) : (
                              <div className="w-full h-full rounded-xl border border-dashed border-[#0c282d]/15 flex flex-col items-center justify-center text-[#476f77] bg-[#F7FBFB]">
                                <Award className="w-8 h-8 mb-3 text-[#0891b2]" strokeWidth={1.5} />
                                <p className="font-mono text-xs text-[#476f77]">Select a record to view</p>
                              </div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Card>
                </motion.div>
              );
            })}
          </Accordion>
        </motion.div>

        {/* Scientific Publications & Research */}
        {publications.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={motionTokens.viewport}
            transition={{ duration: 0.4, ease: EASE }}
            className="mt-16 scroll-mt-24"
          >
            <div className="flex items-center gap-4 mb-6">
              <h3 className="text-sm font-medium text-[#0c282d]">Scientific publications and research</h3>
              <div className="flex-1 h-px bg-[#0c282d]/10" />
              <span className="text-[#476f77] font-mono text-xs hidden sm:block tabular-nums">
                {publications.length} {publications.length === 1 ? 'paper' : 'papers'}
              </span>
            </div>

            <div className="space-y-6">
              {publications.map((pub, pubIdx) => {
                const metricEntries = pub.metrics ? Object.entries(pub.metrics) : [];
                const hasMetrics = metricEntries.length > 0;
                const volumeText = pub.volumeIssue?.trim();
                const showSeparateYear =
                  Boolean(pub.year) && (!volumeText || !volumeText.includes(String(pub.year)));
                const hasActions = Boolean(pub.doi || pub.url || pub.pdfUrl);

                const renderActions = (fullWidth = false) =>
                  hasActions ? (
                    <div className={`flex flex-wrap items-center gap-2.5 ${fullWidth ? 'w-full' : 'shrink-0'}`}>
                      {pub.pdfUrl && (
                        <Button
                          size="default"
                          className={fullWidth ? 'flex-1 min-w-[140px]' : undefined}
                          onClick={() => openSafeUrl(pub.pdfUrl)}
                        >
                          <FileText className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
                          Download PDF
                        </Button>
                      )}
                      {pub.doi && (
                        <Button
                          variant="outline"
                          size="default"
                          className={fullWidth ? 'flex-1 min-w-[124px] bg-white' : 'bg-white'}
                          onClick={() =>
                            openSafeUrl(
                              pub.doi?.startsWith('http') ? pub.doi : `https://doi.org/${pub.doi}`
                            )
                          }
                        >
                          <ExternalLink className="w-4 h-4 mr-2 text-[#0891b2]" strokeWidth={1.75} aria-hidden="true" />
                          DOI paper
                        </Button>
                      )}
                      {pub.url && !pub.doi && (
                        <Button
                          variant="outline"
                          size="default"
                          className={fullWidth ? 'flex-1 min-w-[124px] bg-white' : 'bg-white'}
                          onClick={() => openSafeUrl(pub.url)}
                        >
                          <ExternalLink className="w-4 h-4 mr-2 text-[#0891b2]" strokeWidth={1.75} aria-hidden="true" />
                          View article
                        </Button>
                      )}
                    </div>
                  ) : null;

                return (
                  <motion.article
                    key={pub.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={motionTokens.viewport}
                    transition={{ duration: 0.35, delay: pubIdx * 0.06, ease: EASE }}
                    className="overflow-hidden rounded-2xl border border-[#0c282d]/10 bg-white hover:border-[#0891b2]/40 shadow-xs transition-colors duration-150"
                  >
                    {/* Top Bibliographic Strip */}
                    <div className="px-6 md:px-8 py-3.5 bg-[#F7FBFB] border-b border-[#0c282d]/10 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-x-6 gap-y-2.5">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-mono text-xs font-medium text-[#0e7490] tabular-nums">
                            {String(pubIdx + 1).padStart(2, '0')}
                          </span>
                          <span className="w-px h-3 bg-[#0c282d]/15" aria-hidden="true" />
                          <span className="font-mono text-xs text-[#476f77]">
                            Peer-reviewed journal
                          </span>
                        </div>
                        {pub.accreditation && (
                          <span className="px-2 py-0.5 rounded-md text-xs font-mono bg-emerald-50 border border-emerald-200/80 text-emerald-800">
                            {pub.accreditation}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2.5 gap-y-1 text-xs">
                        <div className="flex items-start sm:items-center gap-1.5 text-[#0c282d] font-medium">
                          <BookOpen className="w-3.5 h-3.5 text-[#0891b2] shrink-0 mt-0.5 sm:mt-0" strokeWidth={1.5} aria-hidden="true" />
                          <span>{pub.journal}</span>
                        </div>
                        {volumeText && (
                          <div className="flex items-center gap-2.5 pl-5 sm:pl-0">
                            <span className="hidden sm:inline-block w-px h-3 bg-[#0c282d]/15" aria-hidden="true" />
                            <span className="font-mono text-[#476f77] tabular-nums">{volumeText}</span>
                          </div>
                        )}
                        {showSeparateYear && (
                          <div className="flex items-center gap-2.5 pl-5 sm:pl-0">
                            <span className="hidden sm:inline-block w-px h-3 bg-[#0c282d]/15" aria-hidden="true" />
                            <span className="font-mono text-[#476f77] tabular-nums">{pub.year}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Editorial Body */}
                    <div
                      className={
                        hasMetrics
                          ? 'grid grid-cols-1 lg:grid-cols-[1.4fr_0.9fr] lg:divide-x lg:divide-[#0c282d]/10'
                          : ''
                      }
                    >
                      {/* Left Column: Title, Authors, Abstract */}
                      <div className="p-6 md:p-8 flex flex-col justify-between gap-6">
                        <div>
                          <h4 className="text-xl md:text-[1.375rem] font-medium text-[#0c282d] tracking-[-0.015em] leading-[1.3] text-balance mb-3">
                            {pub.title}
                          </h4>

                          <div className="flex items-start gap-2 text-sm text-[#476f77]">
                            <Users className="w-4 h-4 text-[#0891b2] shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
                            <p className="leading-relaxed">
                              {pub.authors.map((author, idx) => (
                                <span key={idx}>
                                  <span
                                    className={
                                      author.includes('Fahmi')
                                        ? 'font-medium text-[#0c282d] underline decoration-[#0891b2]/50 underline-offset-4'
                                        : 'text-[#2d5f68]'
                                    }
                                  >
                                    {author}
                                  </span>
                                  {idx < pub.authors.length - 1 ? ', ' : ''}
                                </span>
                              ))}
                            </p>
                          </div>

                          {pub.abstract && (
                            <div className="mt-6 border-l-2 border-[#0891b2]/35 pl-4">
                              <p className="text-xs font-mono text-[#0e7490] mb-1.5">Abstract</p>
                              <p className="text-sm text-[#2d5f68] leading-[1.7] max-w-[65ch] text-pretty">
                                {pub.abstract}
                              </p>
                            </div>
                          )}
                        </div>

                        {!hasMetrics && ((pub.tags && pub.tags.length > 0) || hasActions) && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#0c282d]/10">
                            {pub.tags && pub.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {pub.tags.map((tag, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2.5 py-1 rounded-md text-xs font-mono bg-[#F7FBFB] border border-[#0c282d]/10 text-[#476f77]"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                            {renderActions(false)}
                          </div>
                        )}
                      </div>

                      {/* Right Column: Key Findings Ledger, Topics & Actions */}
                      {hasMetrics && (
                        <div className="p-6 md:p-8 bg-[#F7FBFB]/60 border-t lg:border-t-0 border-[#0c282d]/10 flex flex-col justify-between gap-6">
                          <div className="space-y-6">
                            <div>
                              <p className="text-xs font-mono text-[#476f77] mb-4">Key findings</p>

                              <div
                                className={`grid gap-x-6 gap-y-4 ${
                                metricEntries.length === 1 ? 'grid-cols-1' : 'grid-cols-1 min-[360px]:grid-cols-2'
                              }`}
                            >
                              {metricEntries.map(([key, val], idx) => (
                                <div
                                  key={key}
                                  className="pb-3 border-b border-[#0c282d]/10"
                                >
                                  <div
                                    className={`text-base sm:text-xl font-mono font-medium tabular-nums tracking-tight ${
                                        idx === 0 ? 'text-[#0e7490]' : 'text-[#0c282d]'
                                      }`}
                                    >
                                      {val}
                                    </div>
                                    <div className="text-xs font-mono text-[#476f77] mt-1">
                                      {formatMetricLabel(key)}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {pub.tags && pub.tags.length > 0 && (
                              <div>
                                <p className="text-xs font-mono text-[#476f77] mb-2.5">Topics</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {pub.tags.map((tag, idx) => (
                                    <span
                                      key={idx}
                                      className="px-2.5 py-1 rounded-md text-xs font-mono bg-white border border-[#0c282d]/10 text-[#2d5f68]"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {renderActions(true)}
                        </div>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
