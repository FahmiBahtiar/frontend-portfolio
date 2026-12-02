'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  Users,
  Award,
  Loader2,
  Briefcase,
  GraduationCap,
  ArrowUpRight,
  Activity,
  Plane,
  Mail,
  CheckCircle2,
  Layers,
  Search,
  ExternalLink,
  ShieldCheck,
  Server,
  Database,
  Cpu,
  Image as ImageIcon,
  Plus,
  MessageSquare
} from 'lucide-react';
import Link from 'next/link';
import { AboutService } from '@/lib/services/about';
import { HeroService } from '@/lib/services/hero';
import { EducationService } from '@/lib/services/education';
import { galleryApi, type MissionPhoto } from '@/lib/services/gallery';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ContactMessage, HangarItem } from '@/lib/types/admin';

interface DashboardFlightEntry {
  id: string;
  callsign?: string;
  company: string;
  departure: {
    roles?: string[];
    highlightedRole?: string;
    code?: string;
    date?: string;
  };
  arrival?: {
    status?: string;
    code?: string;
    date?: string;
  };
  projectName: string;
  duration?: string;
  category?: string;
  order?: number;
  isActive?: boolean;
}

const genericFetcher = async (url: string) => {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
};

export default function AdminDashboard() {
  const [activityFilter, setActivityFilter] = useState<'all' | 'achievement' | 'project' | 'education'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch real data via SWR
  const { data: profile, isLoading: isProfileLoading } = useSWR('hero-profile', () => HeroService.getHeroProfile());
  const { data: passions = [], isLoading: isPassionsLoading } = useSWR('passions', () => AboutService.getPassions());
  const { data: highlights = [], isLoading: isHighlightsLoading } = useSWR('highlights', () => AboutService.getHighlights());
  const { data: education = [], isLoading: isEducationLoading } = useSWR('education', () => EducationService.getEducationRecords());
  const { data: achievements = [], isLoading: isAchievementsLoading } = useSWR('achievements', () => EducationService.getAchievements());
  const { data: hangarItems = [] } = useSWR<HangarItem[]>('/api/admin/experience/projects', genericFetcher);
  const { data: flights = [] } = useSWR<DashboardFlightEntry[]>('/api/admin/experience/flights', genericFetcher);
  const { data: messages = [] } = useSWR<ContactMessage[]>('/api/admin/communication/messages', genericFetcher);
  const { data: galleryPhotos = [] } = useSWR<MissionPhoto[]>('gallery', () => galleryApi.getAll().catch(() => []));

  const isLoading = isProfileLoading || isPassionsLoading || isHighlightsLoading || isEducationLoading || isAchievementsLoading;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading dashboard telemetry</p>
      </div>
    );
  }

  const totalProjects = hangarItems.length + flights.length;
  const totalContentItems =
    passions.length +
    highlights.length +
    education.length +
    achievements.length +
    hangarItems.length +
    flights.length +
    galleryPhotos.length;
  const unreadMessagesCount = messages.filter((m) => m.status === 'unread').length;

  const moduleChecks = [
    { title: 'Hero & passport', ready: Boolean(profile?.name) && passions.length > 0, count: `${passions.length} passions` },
    { title: 'Flight logbook', ready: flights.length > 0, count: `${flights.length} roles` },
    { title: 'Aircraft hangar', ready: hangarItems.length > 0, count: `${hangarItems.length} projects` },
    { title: 'Education & honors', ready: education.length > 0 || achievements.length > 0, count: `${achievements.length} achievements` },
    { title: 'Mission gallery', ready: galleryPhotos.length > 0, count: `${galleryPhotos.length} photos` },
    { title: 'Communication hub', ready: true, count: `${messages.length} inquiries` },
  ];
  const readyModules = moduleChecks.filter((m) => m.ready).length;
  const completenessPct = Math.round((readyModules / moduleChecks.length) * 100);

  const stats = [
    {
      label: 'Total content records',
      value: totalContentItems.toString(),
      subtext: `${achievements.length} certs · ${totalProjects} projects`,
      icon: Layers,
    },
    {
      label: 'Projects & work logs',
      value: totalProjects.toString(),
      subtext: `${hangarItems.length} hangar · ${flights.length} logbook`,
      icon: Plane,
    },
    {
      label: 'Education & awards',
      value: `${education.length + achievements.length}`,
      subtext: `${education.length} academic · ${achievements.length} awards`,
      icon: GraduationCap,
    },
    {
      label: 'Contact inquiries',
      value: messages.length.toString(),
      subtext: unreadMessagesCount > 0 ? `${unreadMessagesCount} unread` : 'All inquiries read',
      icon: Mail,
      highlight: unreadMessagesCount > 0,
    },
  ];

  const allActivities = [
    ...achievements.map((a) => ({
      id: `ach-${a.id}`,
      title: a.title,
      description: `Issued by ${a.issuer || 'Accredited issuer'} · ${a.category}`,
      date: a.date ? new Date(a.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Verified',
      type: 'achievement' as const,
      typeName: 'Achievement',
      icon: Award,
      href: '/admin/education/achievements',
    })),
    ...flights.map((f) => ({
      id: `flt-${f.id}`,
      title: `${f.company} — ${f.departure?.highlightedRole || 'Role'}`,
      description: `${f.projectName} · ${f.duration} mo`,
      date: f.departure?.date || 'Recent',
      type: 'project' as const,
      typeName: 'Work flight',
      icon: Plane,
      href: '/admin/projects/logbook',
    })),
    ...hangarItems.map((h) => ({
      id: `hng-${h.id}`,
      title: h.name,
      description: `${h.model} · ${h.classification}`,
      date: 'Active project',
      type: 'project' as const,
      typeName: 'Hangar project',
      icon: Briefcase,
      href: '/admin/projects/hangar',
    })),
    ...education.map((e) => ({
      id: `edu-${e.id}`,
      title: e.degree || 'Degree program',
      description: `${e.institution} (${e.gpa || '-'})`,
      date: e.period || 'Academic',
      type: 'education' as const,
      typeName: 'Education',
      icon: GraduationCap,
      href: '/admin/education/records',
    })),
  ];

  const filteredActivities = allActivities.filter((act) => {
    const matchesFilter = activityFilter === 'all' || act.type === activityFilter;
    const matchesSearch =
      searchQuery === '' ||
      act.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      act.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      act.typeName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const quickShortcuts = [
    { title: 'Add project', href: '/admin/projects/hangar', icon: Plus, desc: 'Showcase repository' },
    { title: 'Log flight', href: '/admin/projects/logbook', icon: Plane, desc: 'Add career role' },
    { title: 'Hero profile', href: '/admin/hero/profile', icon: Users, desc: 'Update bio & roles' },
    { title: 'Add photo', href: '/admin/gallery', icon: ImageIcon, desc: 'Mission gallery' },
    { title: 'Tech skills', href: '/admin/about/skills', icon: Layers, desc: 'Proficiencies & tools' },
    { title: 'Messages', href: '/admin/communication', icon: MessageSquare, desc: `${unreadMessagesCount} unread` },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <span className="text-lg font-medium text-[#0891b2]">
                {profile?.name ? profile.name[0] : 'B'}
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-2xl font-medium tracking-tight text-slate-900">
                  Dashboard
                </h1>
                <span className="px-2 py-0.5 rounded-md text-xs font-mono bg-slate-100 border border-slate-200 text-slate-700">
                  {profile?.name || 'Fahmi Bahtiar'}
                </span>
              </div>
              <p className="text-sm text-slate-600">
                Portfolio overview, content records, and incoming inquiries
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 h-9 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700 transition-colors"
            >
              <span>View live site</span>
              <ExternalLink className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
            </Link>
            <Link
              href="/admin/projects/hangar"
              className="flex items-center gap-2 px-4 h-9 rounded-lg bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium text-sm transition-colors"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>Add project</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="bg-white border border-slate-200 shadow-none">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-slate-500">
                    {stat.label}
                  </span>
                  <Icon
                    className={`w-4 h-4 ${stat.highlight ? 'text-amber-600' : 'text-[#0891b2]'}`}
                    strokeWidth={1.5}
                  />
                </div>
                <div className="text-3xl font-medium tracking-tight text-slate-900 tabular-nums">
                  {stat.value}
                </div>
                <p className="text-xs text-slate-500 font-mono tabular-nums mt-1.5">
                  {stat.subtext}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Telemetry & Module Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-white border border-slate-200 shadow-none">
          <CardHeader className="pb-4 border-b border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <CardTitle className="text-base font-medium text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                Module coverage
              </CardTitle>
              <span className="text-xs font-mono tabular-nums text-[#0e7490] bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 rounded-md w-fit">
                {completenessPct}% populated ({readyModules}/{moduleChecks.length})
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-5">
            <div className="space-y-2">
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0891b2] rounded-full transition-[width] duration-300"
                  style={{ width: `${completenessPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {moduleChecks.map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${item.ready ? 'text-emerald-600' : 'text-slate-400'}`}
                    strokeWidth={1.5}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">{item.count}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border border-slate-200 shadow-none flex flex-col justify-between">
          <CardHeader className="pb-4 border-b border-slate-200">
            <CardTitle className="text-base font-medium text-slate-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
              Platform specs
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} /> Engine
              </span>
              <span className="font-mono text-slate-900 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                Next.js 16
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} /> API gateway
              </span>
              <span className="font-mono text-slate-900 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                api.blimbing.me
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} /> Auth
              </span>
              <span className="font-mono text-slate-900 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                NextAuth + JWT
              </span>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                <p className="text-xs text-slate-700">
                  API connection active
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Two-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-white border border-slate-200 shadow-none flex flex-col">
          <CardHeader className="border-b border-slate-200 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base font-medium text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                  Recent portfolio records
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Achievements, flight logs, and showcase entries
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'achievement', label: 'Awards' },
                  { id: 'project', label: 'Projects' },
                  { id: 'education', label: 'Education' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActivityFilter(tab.id as typeof activityFilter)}
                    className={`px-3 h-8 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activityFilter === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" strokeWidth={1.5} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter records"
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0891b2]"
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0 flex-1 overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="border-b border-slate-200 hover:bg-transparent">
                  <TableHead className="w-12"></TableHead>
                  <TableHead className="text-slate-600 font-medium text-xs">Title & description</TableHead>
                  <TableHead className="hidden md:table-cell text-slate-600 font-medium text-xs">Category</TableHead>
                  <TableHead className="text-right text-slate-600 font-medium text-xs">Date</TableHead>
                  <TableHead className="text-right text-slate-600 font-medium text-xs w-20">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredActivities.slice(0, 7).map((activity) => {
                  const Icon = activity.icon;
                  return (
                    <TableRow key={activity.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                      <TableCell>
                        <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0891b2]">
                          <Icon className="w-4 h-4" strokeWidth={1.5} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-slate-900 text-sm">{activity.title}</div>
                        <div className="text-xs text-slate-500 truncate max-w-sm sm:max-w-md">
                          {activity.description}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="inline-block px-2 py-0.5 rounded-md text-xs font-mono bg-slate-100 border border-slate-200 text-slate-700">
                          {activity.typeName}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-slate-500 text-xs font-mono tabular-nums whitespace-nowrap">
                        {activity.date}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={activity.href}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0891b2] hover:text-[#0e7490] px-2 py-1 rounded-md hover:bg-slate-100 transition-colors"
                        >
                          <span>Manage</span>
                          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredActivities.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-slate-500 text-sm">
                      No matching records found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
          <div className="px-5 py-3 border-t border-slate-200 bg-white flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono tabular-nums">Showing {Math.min(filteredActivities.length, 7)} of {filteredActivities.length} items</span>
            <Link href="/admin/education/achievements" className="text-[#0891b2] hover:underline font-medium">
              View all achievements →
            </Link>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="bg-white border border-slate-200 shadow-none">
            <CardHeader className="pb-3 border-b border-slate-200">
              <CardTitle className="text-base font-medium text-slate-900">
                Quick actions
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-2 gap-2.5">
                {quickShortcuts.map((shortcut, idx) => {
                  const Icon = shortcut.icon;
                  return (
                    <Link href={shortcut.href} key={idx} className="block">
                      <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors flex flex-col justify-between h-full">
                        <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 mb-2">
                          <Icon className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                        </div>
                        <div>
                          <h4 className="text-xs font-medium text-slate-900">
                            {shortcut.title}
                          </h4>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {shortcut.desc}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border border-slate-200 shadow-none">
            <CardHeader className="pb-3 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-medium text-slate-900 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                  Latest inquiries
                </CardTitle>
                <Link
                  href="/admin/communication"
                  className="text-xs font-medium text-[#0891b2] hover:underline font-mono tabular-nums"
                >
                  View all ({messages.length})
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-2.5">
              {messages.slice(0, 3).map((msg) => (
                <Link href="/admin/communication" key={msg.id} className="block">
                  <div className={`p-3 rounded-xl border transition-colors ${
                    msg.status === 'unread'
                      ? 'bg-amber-50 border-amber-200 hover:border-amber-300'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-slate-900 truncate">
                        {msg.name || 'Anonymous visitor'}
                      </span>
                      {msg.status === 'unread' ? (
                        <span className="px-2 py-0.5 rounded-md text-xs font-mono bg-amber-100 text-amber-800">
                          New
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500 font-mono">
                          Read
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-slate-700 truncate">
                      {msg.subject || 'Portfolio inquiry'}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {msg.message}
                    </p>
                  </div>
                </Link>
              ))}

              {messages.length === 0 && (
                <div className="text-center py-6 text-slate-500 text-xs">
                  No incoming messages yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}