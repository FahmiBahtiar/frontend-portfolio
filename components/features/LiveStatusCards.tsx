'use client';

import { useState, useEffect, useRef } from 'react';
import useSWR from 'swr';
import { useInView } from 'motion/react';
import Image from 'next/image';
import { 
  Radio, 
  Radar, 
  Gamepad2, 
  Plane, 
  Wifi, 
  WifiOff, 
  ExternalLink, 
  Clock, 
  Disc
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface LanyardActivity {
  id?: string;
  name: string;
  type: number;
  state?: string | null;
  details?: string | null;
  timestamps?: { start?: number; end?: number } | null;
  assets?: {
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
  } | null;
}

interface LanyardResponse {
  data?: {
    discord_status: 'online' | 'idle' | 'dnd' | 'offline';
    discord_user: {
      id: string;
      username: string;
      discriminator: string;
      avatar: string;
      avatar_decoration_data?: { asset?: string } | null;
      global_name?: string;
    };
    activities: LanyardActivity[];
    listening_to_spotify?: boolean;
    spotify?: {
      song: string;
      artist: string;
      album_art_url: string;
    } | null;
  };
}

interface IvaoResponse {
  online: boolean;
  type?: 'pilot' | 'atc';
  vid: string;
  callsign?: string;
  departure?: string;
  arrival?: string;
  aircraft?: string;
  altitude?: number;
  groundSpeed?: number;
  heading?: number;
  state?: string;
  frequency?: string;
  status?: string;
}

export function LiveStatusCards() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { margin: '200px' });

  // 1. Fetch Discord presence via Lanyard API (only when visible)
  const { data: lanyardRes } = useSWR<LanyardResponse>(
    isInView ? 'https://api.lanyard.rest/v1/users/467600406000697354' : null,
    fetcher,
    {
      refreshInterval: 30000,
      revalidateOnFocus: false,
      dedupingInterval: 15000,
      errorRetryCount: 2,
    }
  );

  // 2. Fetch IVAO status via internal proxy API (fetch ONCE when visible, zero background interval polling to keep Discord logs completely silent)
  const { data: ivaoData } = useSWR<IvaoResponse>(
    isInView ? '/api/ivao/status?vid=704291' : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 120000,
      errorRetryCount: 0,
    }
  );

  const discordData = lanyardRes?.data;
  const user = discordData?.discord_user;
  const status = discordData?.discord_status || 'offline';

  // Find custom status and active game/activity
  const customStatusActivity = discordData?.activities?.find((a) => a.type === 4);
  const customStatusText = customStatusActivity?.state || '';
  
  const gameActivity = discordData?.activities?.find((a) => a.type !== 4 && a.name !== 'Spotify');

  // Elapsed timer for game activity
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const startTime = gameActivity?.timestamps?.start;
    if (!startTime) return;

    const tick = () => setNowMs(Date.now());
    const initTimer = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [gameActivity?.timestamps?.start]);

  const elapsedString = (() => {
    const startTime = gameActivity?.timestamps?.start;
    if (!startTime || nowMs === null) return '';
    const diffSec = Math.max(0, Math.floor((nowMs - startTime) / 1000));
    const hours = Math.floor(diffSec / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);
    const seconds = diffSec % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return hours > 0
      ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)} elapsed`
      : `${pad(minutes)}:${pad(seconds)} elapsed`;
  })();

  // Status mapping
  const statusConfig = {
    online: { label: 'Online', dotColor: 'bg-emerald-600', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    dnd: { label: 'Do not disturb', dotColor: 'bg-rose-600', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
    idle: { label: 'Away', dotColor: 'bg-amber-600', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
    offline: { label: 'Offline', dotColor: 'bg-slate-400', badgeClass: 'bg-slate-50 text-slate-600 border-slate-200' },
  }[status];

  const avatarUrl = user?.avatar
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
    : 'https://cdn.discordapp.com/embed/avatars/0.png';

  return (
    <div ref={containerRef} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* DISCORD STATUS CARD */}
      <Card className="border border-[#0c282d]/10 hover:border-[#0891b2]/40 hover:-translate-y-0.5 transition-[transform,border-color] duration-150 bg-white shadow-xs rounded-2xl">
        <CardContent className="p-6 flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2]">
                <Radio className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-sm font-medium text-[#0c282d]">Discord network</div>
                <div className="text-xs text-[#476f77]">Gateway presence</div>
              </div>
            </div>
            <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-mono border ${statusConfig.badgeClass}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dotColor}`} />
              <span>{statusConfig.label}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#0c282d]/10 bg-[#F7FBFB] p-4 mb-4">
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-[#0c282d]/15 bg-white">
                  <Image
                    src={avatarUrl}
                    alt={user?.username || 'Discord Avatar'}
                    width={48}
                    height={48}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${statusConfig.dotColor}`} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-medium text-[#0c282d] truncate">
                    {user?.username || 'blimbing_'}
                  </h4>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-white border border-[#0c282d]/10 text-[#0e7490]">
                    JAWA
                  </span>
                </div>
                {customStatusText ? (
                  <p className="text-xs text-[#2d5f68] truncate mt-0.5">
                    &ldquo;{customStatusText}&rdquo;
                  </p>
                ) : (
                  <p className="text-xs text-[#476f77] font-mono truncate mt-0.5">
                    Live Discord presence
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3.5 pt-3 border-t border-[#0c282d]/10">
              {gameActivity ? (
                <div className="flex items-center justify-between gap-3 bg-white rounded-lg p-2.5 border border-[#0c282d]/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center shrink-0">
                      <Gamepad2 className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#0c282d] truncate">{gameActivity.name}</div>
                      {elapsedString && (
                        <div className="text-xs text-[#476f77] font-mono tabular-nums flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#0891b2]" strokeWidth={1.5} />
                          <span>{elapsedString}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-mono text-[#0e7490] bg-[#E2F4F3] px-2 py-0.5 rounded-md border border-[#0c282d]/10 shrink-0">
                    Active
                  </span>
                </div>
              ) : discordData?.listening_to_spotify && discordData.spotify ? (
                <div className="flex items-center justify-between gap-3 bg-white rounded-lg p-2.5 border border-[#0c282d]/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center shrink-0">
                      <Disc className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#0c282d] truncate">{discordData.spotify.song}</div>
                      <div className="text-xs text-[#476f77] truncate">{discordData.spotify.artist}</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">
                    Spotify
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-[#476f77] py-1">
                  <Wifi className="w-3.5 h-3.5 text-[#0891b2]" strokeWidth={1.5} />
                  <span>Discord client connected · Ready to chat</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[#476f77] pt-2 border-t border-[#0c282d]/10">
            <span>Voice system: Online</span>
            <span className="text-[#0e7490] tabular-nums">UID: 4676…7354</span>
          </div>
        </CardContent>
      </Card>

      {/* IVAO TELEMETRY CARD */}
      <Card className="border border-[#0c282d]/10 hover:border-[#0891b2]/40 hover:-translate-y-0.5 transition-[transform,border-color] duration-150 bg-white shadow-xs rounded-2xl">
        <CardContent className="p-6 flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2]">
                <Radar className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-sm font-medium text-[#0c282d]">IVAO network</div>
                <div className="text-xs text-[#476f77]">Flight simulation telemetry</div>
              </div>
            </div>
            <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-mono border ${
              ivaoData?.online ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-[#F7FBFB] text-[#0e7490] border-[#0c282d]/10'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${ivaoData?.online ? 'bg-emerald-600' : 'bg-[#0891b2]'}`} />
              <span>{ivaoData?.online ? 'Airborne' : 'Standby'}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#0c282d]/10 bg-[#F7FBFB] p-4 mb-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-white border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2] shrink-0">
                <Plane className="w-5 h-5 transform -rotate-45" strokeWidth={1.5} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-medium text-[#0c282d] truncate">
                    Fahmi Bahtiar
                  </h4>
                  <span className="text-xs font-mono tabular-nums px-2 py-0.5 rounded bg-white border border-[#0c282d]/10 text-[#0e7490]">
                    VID: 704291
                  </span>
                </div>
                <p className="text-xs text-[#476f77] truncate mt-0.5">
                  International Virtual Aviation Organisation
                </p>
              </div>
            </div>

            <div className="mt-3.5 pt-3 border-t border-[#0c282d]/10">
              {ivaoData?.online ? (
                <div className="bg-white rounded-lg p-2.5 border border-[#0c282d]/10">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-[#0c282d]">
                      {ivaoData.callsign} · {ivaoData.departure} → {ivaoData.arrival}
                    </span>
                    <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {ivaoData.state || 'En route'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#476f77]">
                    <span>ALT: {ivaoData.altitude?.toLocaleString()} ft</span>
                    <span>·</span>
                    <span>SPD: {ivaoData.groundSpeed} kts</span>
                    <span>·</span>
                    <span>HDG: {ivaoData.heading}°</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 bg-white rounded-lg p-2.5 border border-[#0c282d]/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center shrink-0">
                      <WifiOff className="w-4 h-4 text-[#476f77]" strokeWidth={1.5} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#0c282d]">Flight deck standby</div>
                      <div className="text-xs text-[#476f77] font-mono tabular-nums">Transponder 1200 · VFR standby</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-[#476f77] bg-[#F7FBFB] px-2 py-0.5 rounded-md border border-[#0c282d]/10 shrink-0">
                    Hangar
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[#476f77] pt-2 border-t border-[#0c282d]/10">
            <span>Airport: WAHS (Semarang)</span>
            <a
              href="https://www.ivao.aero/Member.aspx?Id=704291"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0e7490] font-medium hover:underline flex items-center gap-1"
            >
              <span>ivao.aero</span>
              <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
