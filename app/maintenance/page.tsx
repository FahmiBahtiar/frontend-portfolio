import type { Metadata } from 'next';
import { CalendarClock, Mail, Wrench, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { INTERNAL_API_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Under Maintenance | Fahmi Bahtiar',
  description: 'System is currently undergoing scheduled infrastructure upgrades.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

const BACKEND_URL = INTERNAL_API_URL;

interface MaintenanceData {
  enabled: boolean;
  startAt?: string | null;
  endAt?: string | null;
  note?: string | null;
  title?: string | null;
  isActive: boolean;
}

const formatDateTime = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

const getMaintenanceData = async (): Promise<MaintenanceData | null> => {
  try {
    const response = await fetch(`${BACKEND_URL}/maintenance`, { cache: 'no-store' });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.data ?? null;
  } catch {
    return null;
  }
};

export default async function MaintenancePage() {
  const maintenance = await getMaintenanceData();
  const title = maintenance?.title?.trim() || 'System maintenance';
  const note = maintenance?.note?.trim() ||
    'The site is undergoing scheduled infrastructure upgrades and system tuning. Services will resume shortly.';
  const startAt = formatDateTime(maintenance?.startAt);
  const endAt = formatDateTime(maintenance?.endAt);

  return (
    <div className="min-h-screen bg-[#E2F4F3] text-[#0c282d] flex flex-col justify-between">
      <div className="mx-auto w-full max-w-4xl px-6 py-16 md:py-24 flex-1 flex flex-col items-center justify-center text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white border border-[#0c282d]/10 text-xs font-mono text-[#0e7490] mb-8">
          <span className="w-2 h-2 rounded-full bg-[#0891b2]" />
          <span>Flight deck standby</span>
        </div>

        <div className="relative mb-8">
          <div className="w-16 h-16 rounded-2xl bg-white border border-[#0c282d]/10 shadow-xs flex items-center justify-center text-[#0891b2]">
            <Wrench className="w-7 h-7" strokeWidth={1.5} />
          </div>
          <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2]">
            <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-medium text-[#0c282d] tracking-tight mb-4">
          {title}
        </h1>
        <p className="max-w-2xl text-base sm:text-lg text-[#2d5f68] leading-relaxed mb-12">
          {note}
        </p>

        <div className="grid w-full gap-5 sm:grid-cols-2 text-left mb-10">
          <div className="rounded-2xl border border-[#0c282d]/10 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2]">
                <CalendarClock className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-xs font-mono text-[#476f77]">Schedule</p>
                <h3 className="text-sm font-medium text-[#0c282d]">Maintenance window</h3>
              </div>
            </div>
            <p className="text-sm sm:text-base font-medium text-[#0c282d] mt-2 font-mono tabular-nums">
              {startAt || 'Now'}
              <span className="text-[#476f77] font-normal font-sans"> to </span>
              {endAt || 'Until further notice'}
            </p>
            <p className="mt-2 text-xs text-[#476f77]">
              Times displayed in your local timezone.
            </p>
          </div>

          <div className="rounded-2xl border border-[#0c282d]/10 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2]">
                <Mail className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-xs font-mono text-[#476f77]">Direct line</p>
                <h3 className="text-sm font-medium text-[#0c282d]">Need urgent assistance?</h3>
              </div>
            </div>
            <p className="text-sm sm:text-base text-[#0c282d] mt-2">
              Reach out directly at{' '}
              <Link
                href="mailto:fahmibahtiar76@gmail.com"
                className="font-medium text-[#0e7490] hover:text-[#0c282d] underline decoration-[#0e7490]/40 underline-offset-4 transition-colors font-mono"
              >
                fahmibahtiar76@gmail.com
              </Link>
            </p>
            <p className="mt-2 text-xs text-[#476f77]">
              Priority communication remains active.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#0c282d]/10 bg-white px-3.5 py-1.5 font-medium text-[#0c282d]">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            Status: {maintenance?.isActive ? 'Maintenance active' : 'Standby'}
          </span>
          <span className="rounded-lg border border-[#0c282d]/10 bg-white/80 px-3.5 py-1.5 text-[#476f77]">
            Thank you for your patience
          </span>
        </div>
      </div>
    </div>
  );
}