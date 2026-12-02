'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { motion, AnimatePresence } from 'motion/react';
import { Logo } from '@/components/ui/logo';
import { Toaster } from '@/components/ui/sonner';
import {
  Home,
  User,
  GraduationCap,
  Briefcase,
  Radio,
  MessageSquare,
  Settings,
  LogOut,
  ChevronDown,
  Code2,
  Image as ImageIcon,
  Users,
  Shield,
  PanelLeftClose,
  PanelLeft,
  ExternalLink,
  ChevronRight,
  FileText,
  Share2,
  CreditCard,
  Flame,
  Star,
  Layers,
  BookOpen,
  Trophy,
  Plane,
  FolderGit2,
  type LucideIcon,
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

interface SubItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
  subItems?: SubItem[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  // Desktop default: expanded (true), mobile default: closed (false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDesktop, setIsDesktop] = useState(false);

  // Floating popout state for collapsed icon-only mode
  const [popoutItem, setPopoutItem] = useState<{
    item: NavItem;
    top: number;
  } | null>(null);

  // Timeout ref for smooth popout hover transitions
  const popoutCloseTimeout = useRef<NodeJS.Timeout | null>(null);

  // Auto-expand menu group matching current path, merged with per-path user toggles
  const activeGroupLabel = pathname?.startsWith('/admin/hero')
    ? 'Hero Section'
    : pathname?.startsWith('/admin/about')
      ? 'About & Portfolio'
      : pathname?.startsWith('/admin/education')
        ? 'Education'
        : pathname?.startsWith('/admin/projects')
          ? 'Experience & Projects'
          : null;

  const [toggledState, setToggledState] = useState<{
    path: string | null;
    overrides: Record<string, boolean>;
  }>({ path: pathname, overrides: {} });

  // Responsive listener
  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);
      if (!desktop) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Maintain neutral light theme for Admin CMS
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.body.style.backgroundColor = '#F5F7FA';
    return () => {
      document.body.style.backgroundColor = '';
    };
  }, []);

  const navSections: NavSection[] = [
    {
      title: 'Main',
      items: [
        {
          label: 'Dashboard',
          href: '/admin',
          icon: Home,
        },
      ],
    },
    {
      title: 'Content',
      items: [
        {
          label: 'Hero Section',
          href: '/admin/hero',
          icon: User,
          subItems: [
            { label: 'Profile Hero', href: '/admin/hero/profile', icon: FileText },
            { label: 'Social Links', href: '/admin/hero/social', icon: Share2 },
          ],
        },
        {
          label: 'About & Portfolio',
          href: '/admin/about',
          icon: Code2,
          subItems: [
            { label: 'Lanyard Card', href: '/admin/about/lanyard', icon: CreditCard },
            { label: 'Passions', href: '/admin/about/passions', icon: Flame },
            { label: 'Highlights', href: '/admin/about/highlights', icon: Star },
            { label: 'Skills Hangar', href: '/admin/about/skills', icon: Layers },
          ],
        },
        {
          label: 'Education',
          href: '/admin/education',
          icon: GraduationCap,
          subItems: [
            { label: 'Education Records', href: '/admin/education/records', icon: BookOpen },
            { label: 'Achievements', href: '/admin/education/achievements', icon: Trophy },
            { label: 'Publications', href: '/admin/education/publications', icon: FileText },
          ],
        },
        {
          label: 'Experience & Projects',
          href: '/admin/projects',
          icon: Briefcase,
          subItems: [
            { label: 'Flight Logbook', href: '/admin/projects/logbook', icon: Plane },
            { label: 'Aircraft Hangar', href: '/admin/projects/hangar', icon: FolderGit2 },
          ],
        },
        {
          label: 'Mission Gallery',
          href: '/admin/gallery',
          icon: ImageIcon,
        },
      ],
    },
    {
      title: 'Communication',
      items: [
        {
          label: 'Contact Channels',
          href: '/admin/contact',
          icon: Radio,
        },
        {
          label: 'Visitor Messages',
          href: '/admin/communication',
          icon: MessageSquare,
        },
      ],
    },
    {
      title: 'System',
      items: [
        {
          label: 'User Management',
          href: '/admin/users',
          icon: Users,
        },
        {
          label: 'System Settings',
          href: '/admin/settings',
          icon: Settings,
        },
      ],
    },
  ];

  const currentOverrides = toggledState.path === pathname ? toggledState.overrides : {};
  const expandedItems = navSections
    .flatMap((s) => s.items)
    .filter((item) => currentOverrides[item.label] ?? (item.label === activeGroupLabel))
    .map((item) => item.label);

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
    setPopoutItem(null);
  };

  const toggleExpanded = (label: string) => {
    setToggledState((prev) => {
      const baseOverrides = prev.path === pathname ? prev.overrides : {};
      const currentlyExpanded = baseOverrides[label] ?? (label === activeGroupLabel);
      return {
        path: pathname,
        overrides: {
          ...baseOverrides,
          [label]: !currentlyExpanded,
        },
      };
    });
  };

  const isActive = (item: NavItem) => {
    if (item.href === '/admin') {
      return pathname === '/admin';
    }
    if (pathname?.startsWith(item.href)) {
      return true;
    }
    if (item.subItems) {
      return item.subItems.some((sub) => pathname?.startsWith(sub.href));
    }
    return false;
  };

  const isCollapsed = !isSidebarOpen && isDesktop;

  // Hover handlers for collapsed sidebar mode
  const handleItemMouseEnter = (item: NavItem, e: React.MouseEvent<HTMLElement>) => {
    if (!isCollapsed) return;
    if (popoutCloseTimeout.current) {
      clearTimeout(popoutCloseTimeout.current);
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const maxTop = typeof window !== 'undefined' ? window.innerHeight - 280 : 520;
    setPopoutItem({
      item,
      top: Math.max(12, Math.min(rect.top - 6, maxTop)),
    });
  };

  const handleItemMouseLeave = () => {
    if (!isCollapsed) return;
    popoutCloseTimeout.current = setTimeout(() => {
      setPopoutItem(null);
    }, 150);
  };

  const handlePopoutMouseEnter = () => {
    if (popoutCloseTimeout.current) {
      clearTimeout(popoutCloseTimeout.current);
    }
  };

  const handlePopoutMouseLeave = () => {
    popoutCloseTimeout.current = setTimeout(() => {
      setPopoutItem(null);
    }, 150);
  };

  const sidebarWidth = isDesktop ? (isSidebarOpen ? 260 : 72) : 260;

  return (
    <div className="min-h-screen h-screen bg-[#F5F7FA] text-slate-900 overflow-hidden overscroll-behavior-contain">
      <Toaster position="top-right" richColors />

      {/* Sidebar */}
      <aside
        className="fixed left-0 top-0 h-full bg-white border-r border-slate-200 flex flex-col shrink-0 z-30 transition-[width,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          width: `${sidebarWidth}px`,
          transform: !isDesktop && !isSidebarOpen ? 'translateX(-100%)' : 'translateX(0)',
        }}
      >
        {/* Logo & Header */}
        <div className="h-16 px-4 border-b border-slate-200 flex items-center shrink-0 bg-white">
          <Link
            href="/admin"
            className="flex items-center gap-3 w-full overflow-hidden"
          >
            <div className="w-9 h-9 shrink-0 flex items-center justify-center">
              <Logo size={32} />
            </div>
            <div
              className={`min-w-0 transition-opacity duration-150 overflow-hidden ${
                isCollapsed ? 'opacity-0 max-w-0 pointer-events-none' : 'opacity-100 max-w-[180px]'
              }`}
            >
              <h1 className="text-slate-900 font-medium text-sm leading-tight truncate whitespace-nowrap">
                Admin panel
              </h1>
              <p className="text-slate-500 text-xs truncate whitespace-nowrap">
                Portfolio CMS
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav
          className={`flex-1 py-3 space-y-4 overflow-y-auto overflow-x-hidden ${
            isCollapsed ? 'px-2' : 'px-3'
          }`}
        >
          {navSections.map((section, sIndex) => (
            <div key={section.title} className="space-y-1">
              <div
                className={`transition-opacity duration-150 overflow-hidden whitespace-nowrap ${
                  isCollapsed
                    ? 'opacity-0 h-0 my-0 py-0'
                    : 'opacity-100 px-3 pt-2 pb-1 text-xs font-medium text-slate-500'
                }`}
              >
                {section.title}
              </div>
              {isCollapsed && sIndex > 0 && (
                <div className="my-2 border-t border-slate-200 w-8 mx-auto" />
              )}

              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item);
                  const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
                  const isExpanded = expandedItems.includes(item.label);

                  return (
                    <div
                      key={item.label}
                      className="relative"
                      onMouseEnter={(e) => handleItemMouseEnter(item, e)}
                      onMouseLeave={handleItemMouseLeave}
                    >
                      {hasSubItems ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (isCollapsed) {
                              setIsSidebarOpen(true);
                              if (!expandedItems.includes(item.label)) {
                                toggleExpanded(item.label);
                              }
                            } else {
                              toggleExpanded(item.label);
                            }
                          }}
                          className={`w-full flex items-center rounded-lg transition-colors duration-150 cursor-pointer ${
                            isCollapsed
                              ? 'justify-center p-2 h-10'
                              : 'justify-between px-3 h-9'
                          } ${
                            !isCollapsed && isExpanded
                              ? 'bg-slate-100 text-slate-900 font-medium'
                              : active
                              ? isCollapsed
                                ? 'bg-[#0891b2] text-white font-medium'
                                : 'bg-cyan-50 text-[#0e7490] font-medium'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                          aria-label={item.label}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isCollapsed && active
                                  ? 'text-white'
                                  : active || isExpanded
                                  ? 'text-[#0891b2]'
                                  : 'text-slate-500'
                              }`}
                              strokeWidth={1.5}
                            />
                            <span
                              className={`text-sm truncate whitespace-nowrap ${
                                isCollapsed
                                  ? 'opacity-0 max-w-0 overflow-hidden'
                                  : 'opacity-100 max-w-[150px]'
                              }`}
                            >
                              {item.label}
                            </span>
                          </div>

                          <div
                            className={`text-slate-400 shrink-0 ${
                              isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'
                            }`}
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-150 ${
                                isExpanded ? 'rotate-0' : '-rotate-90'
                              }`}
                              strokeWidth={1.5}
                            />
                          </div>
                        </button>
                      ) : (
                        <Link
                          href={item.href}
                          className={`w-full flex items-center rounded-lg transition-colors duration-150 ${
                            isCollapsed
                              ? 'justify-center p-2 h-10'
                              : 'justify-between px-3 h-9'
                          } ${
                            active
                              ? 'bg-slate-900 text-white font-medium'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                          aria-label={item.label}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active ? 'text-white' : 'text-slate-500'
                              }`}
                              strokeWidth={1.5}
                            />
                            <span
                              className={`text-sm truncate whitespace-nowrap ${
                                isCollapsed
                                  ? 'opacity-0 max-w-0 overflow-hidden'
                                  : 'opacity-100 max-w-[150px]'
                              }`}
                            >
                              {item.label}
                            </span>
                          </div>
                          {item.badge && !isCollapsed && (
                            <span className="bg-[#0891b2] text-white font-mono tabular-nums text-xs px-2 py-0.5 rounded-md">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      )}

                      {/* Sub-items */}
                      {!isCollapsed && hasSubItems && isExpanded && (
                        <div className="relative pl-6 ml-3 mt-1 space-y-0.5">
                          <div
                            className="absolute left-1.5 top-0 w-px bg-slate-200"
                            style={{ bottom: '16px' }}
                          />

                          {item.subItems?.map((subItem) => {
                            const subActive = pathname === subItem.href;
                            const SubIcon = subItem.icon;

                            return (
                              <div
                                key={subItem.href}
                                className="relative flex items-center min-h-8"
                              >
                                <span className="absolute -left-[18px] top-1/2 -translate-y-full w-3.5 h-3.5 border-b border-l border-slate-200 rounded-bl-md pointer-events-none" />

                                <Link
                                  href={subItem.href}
                                  className={`w-full flex items-center gap-2.5 px-3 h-8 rounded-lg text-xs transition-colors duration-150 ${
                                    subActive
                                      ? 'bg-slate-900 text-white font-medium'
                                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                  }`}
                                >
                                  <SubIcon
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      subActive ? 'text-white' : 'text-slate-500'
                                    }`}
                                    strokeWidth={1.5}
                                  />
                                  <span className="truncate">{subItem.label}</span>
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Section */}
        <div className="shrink-0 p-3 border-t border-slate-200 bg-slate-50">
          {status === 'loading' ? (
            <div className="flex items-center justify-center p-2">
              <div className="w-9 h-9 rounded-full bg-slate-200" />
            </div>
          ) : session?.user ? (
            <div className="flex flex-col gap-2">
              <div
                className={`flex items-center gap-2.5 px-1 ${
                  isCollapsed ? 'justify-center' : ''
                }`}
              >
                {session.user.image ? (
                  <Image
                    src={session.user.image}
                    alt={session.user.name || 'User'}
                    width={36}
                    height={36}
                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                    title={isCollapsed ? `${session.user.name} (${session.user.role})` : undefined}
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-full bg-[#0891b2] flex items-center justify-center text-white font-medium text-xs shrink-0"
                    title={isCollapsed ? `${session.user.name} (${session.user.role})` : undefined}
                  >
                    {session.user.name
                      ?.split(' ')
                      .map((n) => n[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2) || 'U'}
                  </div>
                )}
                <div
                  className={`min-w-0 overflow-hidden ${
                    isCollapsed ? 'opacity-0 max-w-0' : 'opacity-100 max-w-[140px]'
                  }`}
                >
                  <p className="text-slate-900 text-xs font-medium truncate whitespace-nowrap">
                    {session.user.name || 'User'}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <p className="text-slate-500 text-xs truncate capitalize whitespace-nowrap">
                      {session.user.role || 'user'}
                    </p>
                    {session.user.role === 'admin' && (
                      <Shield className="w-3 h-3 text-[#0891b2] shrink-0" strokeWidth={1.5} />
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => signOut({ callbackUrl: '/admin/login' })}
                className={`flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50 font-medium transition-colors cursor-pointer ${
                  isCollapsed ? 'w-9 h-9 mx-auto' : 'w-full gap-2 px-3 h-8 text-xs'
                }`}
                title={isCollapsed ? 'Logout' : undefined}
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span
                  className={`overflow-hidden whitespace-nowrap ${
                    isCollapsed ? 'opacity-0 max-w-0' : 'opacity-100'
                  }`}
                >
                  Logout
                </span>
              </button>
            </div>
          ) : (
            <div className="text-center text-slate-500 text-xs py-1">
              {isCollapsed ? '—' : 'Not logged in'}
            </div>
          )}
        </div>
      </aside>

      {/* Floating Popout Submenu & Tooltips for Collapsed Mode */}
      <AnimatePresence>
        {isCollapsed && popoutItem && (
          <motion.div
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -6 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: 'fixed',
              left: '80px',
              top: popoutItem.top,
              zIndex: 9999,
            }}
            onMouseEnter={handlePopoutMouseEnter}
            onMouseLeave={handlePopoutMouseLeave}
            className="pointer-events-auto"
          >
            {popoutItem.item.subItems && popoutItem.item.subItems.length > 0 ? (
              <div className="w-60 rounded-xl bg-white border border-slate-200 shadow-lg p-2 text-slate-900">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200 mb-1">
                  <popoutItem.item.icon className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                  <span className="font-medium text-xs text-slate-900">
                    {popoutItem.item.label}
                  </span>
                </div>

                <div className="space-y-0.5">
                  {popoutItem.item.subItems.map((sub) => {
                    const subActive = pathname === sub.href;
                    const SubIcon = sub.icon;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setPopoutItem(null)}
                        className={`flex items-center gap-2.5 px-3 h-8 rounded-lg text-xs font-medium transition-colors ${
                          subActive
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <SubIcon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            subActive ? 'text-white' : 'text-slate-500'
                          }`}
                          strokeWidth={1.5}
                        />
                        <span className="truncate">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-slate-900 text-white text-xs font-medium px-3 py-1.5 shadow-md whitespace-nowrap">
                {popoutItem.item.label}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isSidebarOpen && !isDesktop && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            type="button"
            aria-label="Close sidebar"
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-20 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Main Content Wrapper */}
      <div
        className="flex-1 flex flex-col min-w-0 h-full overflow-hidden transition-[margin-left] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] bg-[#F5F7FA]"
        style={{
          marginLeft: isDesktop ? `${sidebarWidth}px` : '0',
        }}
      >
        {/* Header */}
        <header className="shrink-0 bg-white border-b border-slate-200">
          <div className="flex items-center justify-between px-6 h-16">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSidebar}
                className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
                aria-label={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                title={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              >
                {isSidebarOpen ? (
                  <PanelLeftClose className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                ) : (
                  <PanelLeft className="w-4 h-4 text-slate-700" strokeWidth={1.5} />
                )}
              </button>

              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                <span>Admin</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.5} />
                <span className="text-slate-900 font-medium capitalize">
                  {pathname === '/admin'
                    ? 'Dashboard overview'
                    : pathname?.replace('/admin/', '').replace(/\//g, ' / ')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:flex items-center gap-1.5 px-3 h-8 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 transition-colors"
              >
                <span>blimbing.me</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
              </Link>

              <div className="flex items-center gap-2 px-3 h-8 rounded-lg bg-slate-50 border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <span className="text-xs text-slate-700 font-mono">
                  Live API
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-y-auto overscroll-behavior-contain">
          {children}
        </main>
      </div>
    </div>
  );
}