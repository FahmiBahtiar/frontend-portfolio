'use client';

import React, {
  useState,
  useRef,
  useMemo,
  useEffect,
  useCallback,
  useSyncExternalStore,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import { Play, Pause, RotateCcw, Plane, Mouse } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIsLiteGraphics } from '@/components/providers/GraphicsModeProvider';
import type { Education } from '@/lib/types/admin';
import {
  buildFlightCorridor,
  buildMilestones,
  type MilestoneRecord,
} from './flight-timeline/types';
import { ManeuveringOrigamiGlider } from './flight-timeline/OrigamiGlider';
import { ArcticSkyWorld } from './flight-timeline/ArcticSkyWorld';
import { FlightTimelineFallback } from './flight-timeline/FlightTimelineFallback';

export type { MilestoneRecord };

const SKY_GRADIENT =
  'linear-gradient(180deg, #CBEAF0 0%, #DCF2F4 42%, #EBF8F8 78%, #F7FBFB 100%)';

// Wakes R3F's render loop when frameloop transitions from 'never' to 'always'
function FrameloopWakeup({ isInView }: { isInView: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (isInView) {
      invalidate();
    }
  }, [isInView, invalidate]);
  return null;
}

// Pre-compiles scene shader programs asynchronously to avoid first-frame stalls
function ShaderPrecompiler() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (typeof gl.compileAsync === 'function') {
      void gl.compileAsync(scene, camera);
    }
  }, [gl, scene, camera]);
  return null;
}

// ── Unified Flight Physics Controller ────────────────────────────────────────
function FlightPhysicsController({
  scrollRef,
  targetScrollRef,
  scrollVelocityRef,
  jumpTargetIdxRef,
  progressBarRef,
  isPlaying,
  maxScroll,
  milestones,
  onMilestoneChange,
}: {
  scrollRef: React.MutableRefObject<number>;
  targetScrollRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
  jumpTargetIdxRef: React.MutableRefObject<number | null>;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
  isPlaying: boolean;
  maxScroll: number;
  milestones: MilestoneRecord[];
  onMilestoneChange: (idx: number) => void;
}) {
  const lastActiveIdx = useRef(0);

  useFrame((_, delta) => {
    const clampedDelta = Math.min(delta, 0.1);

    if (isPlaying) {
      jumpTargetIdxRef.current = null;
      targetScrollRef.current += clampedDelta * 3.2;
      if (targetScrollRef.current > maxScroll) {
        targetScrollRef.current = 0;
        scrollRef.current = 0;
      }
    }

    const prevScroll = scrollRef.current;
    scrollRef.current = THREE.MathUtils.damp(
      scrollRef.current,
      targetScrollRef.current,
      3.2,
      clampedDelta
    );

    scrollVelocityRef.current =
      (scrollRef.current - prevScroll) / Math.max(0.001, clampedDelta);

    if (progressBarRef.current && maxScroll > 0) {
      const pct = THREE.MathUtils.clamp((scrollRef.current / maxScroll) * 100, 0, 100);
      progressBarRef.current.style.transform = `scaleX(${pct / 100})`;
    }

    // Keep clicked tab locked until glide arrives near target
    if (jumpTargetIdxRef.current !== null) {
      const distToTarget = Math.abs(scrollRef.current - targetScrollRef.current);
      if (distToTarget < 1.5) {
        lastActiveIdx.current = jumpTargetIdxRef.current;
        jumpTargetIdxRef.current = null;
      }
      return;
    }

    const current = scrollRef.current;
    let closestIdx = 0;
    let minDiff = Infinity;
    for (let i = 0; i < milestones.length; i++) {
      const diff = Math.abs(current - milestones[i].targetScroll);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = i;
      }
    }

    if (closestIdx !== lastActiveIdx.current) {
      lastActiveIdx.current = closestIdx;
      onMilestoneChange(closestIdx);
    }
  });

  return null;
}

const emptySubscribe = () => () => {};

// ── Master Component: ItomPaperFlightTimeline ────────────────────────────────
export function ItomPaperFlightTimeline({
  educationRecords,
}: {
  educationRecords?: Education[];
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [isInView, setIsInView] = useState(false);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const isLiteGraphics = useIsLiteGraphics();
  const reduceMotion = Boolean(useReducedMotion());

  const scrollRef = useRef<number>(0);
  const targetScrollRef = useRef<number>(0);
  const scrollVelocityRef = useRef<number>(0);
  const jumpTargetIdxRef = useRef<number | null>(null);
  const isInViewRef = useRef<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const [webGLSupported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      const c = document.createElement('canvas');
      gl =
        (c.getContext('webgl2') as WebGL2RenderingContext | null) ||
        (c.getContext('webgl') as WebGLRenderingContext | null) ||
        (c.getContext('experimental-webgl') as WebGLRenderingContext | null);
      return Boolean(gl);
    } catch {
      return false;
    } finally {
      try {
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {}
    }
  });

  const milestones = useMemo(
    () => buildMilestones(educationRecords),
    [educationRecords]
  );

  const corridor = useMemo(
    () => buildFlightCorridor(milestones),
    [milestones]
  );

  // Viewport Intersection Observer (re-binds when milestones mount containerRef)
  useEffect(() => {
    const el = containerRef.current;
    if (!mounted || !el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInViewRef.current = entry.isIntersecting;
        setIsInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasEnteredView(true);
        }
      },
      { threshold: 0, rootMargin: '40px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted, milestones.length]);

  // ── Scroll, Drag, Touch & Scoped Keyboard Physics ──────────────────────────
  useEffect(() => {
    if (!mounted) return;
    const container = containerRef.current;
    if (!container) return;

    const maxScroll = corridor.maxScroll;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rawDelta = e.deltaY;
      const clampedDelta = Math.sign(rawDelta) * Math.min(80, Math.abs(rawDelta));
      const delta = clampedDelta * 0.014;
      jumpTargetIdxRef.current = null;
      targetScrollRef.current = THREE.MathUtils.clamp(
        targetScrollRef.current + delta,
        0,
        maxScroll
      );
      setIsPlaying(false);
    };

    let isDragging = false;
    let lastY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button, a, input, [role="button"]')) return;
      isDragging = true;
      lastY = e.clientY;
      jumpTargetIdxRef.current = null;
      setIsPlaying(false);
      try {
        container.setPointerCapture(e.pointerId);
      } catch {}
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dy = lastY - e.clientY;
      lastY = e.clientY;

      targetScrollRef.current = THREE.MathUtils.clamp(
        targetScrollRef.current + dy * 0.038,
        0,
        maxScroll
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (isDragging) {
        try {
          container.releasePointerCapture(e.pointerId);
        } catch {}
        isDragging = false;
      }
    };

    let touchY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement).closest('button, a, input, [role="button"]')) return;
      if (e.touches.length === 1) {
        touchY = e.touches[0].clientY;
        jumpTargetIdxRef.current = null;
        setIsPlaying(false);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const currentY = e.touches[0].clientY;
        const dy = touchY - currentY;
        touchY = currentY;

        targetScrollRef.current = THREE.MathUtils.clamp(
          targetScrollRef.current + dy * 0.038,
          0,
          maxScroll
        );
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isInViewRef.current) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        jumpTargetIdxRef.current = null;
        targetScrollRef.current = THREE.MathUtils.clamp(
          targetScrollRef.current + 4.0,
          0,
          maxScroll
        );
        setIsPlaying(false);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        jumpTargetIdxRef.current = null;
        targetScrollRef.current = THREE.MathUtils.clamp(
          targetScrollRef.current - 4.0,
          0,
          maxScroll
        );
        setIsPlaying(false);
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('pointercancel', handlePointerUp);
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('pointercancel', handlePointerUp);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mounted, corridor.maxScroll, milestones.length]);

  const handleSelectMilestone = useCallback(
    (idx: number) => {
      setSelectedIdx(idx);
      jumpTargetIdxRef.current = idx;
      if (milestones[idx]) {
        targetScrollRef.current = milestones[idx].targetScroll;
        if (reduceMotion) {
          scrollRef.current = milestones[idx].targetScroll;
        }
      }
      setIsPlaying(false);
    },
    [milestones, reduceMotion]
  );

  const handleResetDeparture = useCallback(() => {
    setSelectedIdx(0);
    jumpTargetIdxRef.current = 0;
    targetScrollRef.current = 0;
    scrollRef.current = 0;
    setIsPlaying(false);
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
    }
  }, []);

  if (!mounted) {
    return (
      <div
        className="w-full relative rounded-2xl overflow-hidden border border-[#0c282d]/12 shadow-sm min-h-[640px] md:min-h-[700px]"
        style={{ background: SKY_GRADIENT }}
      />
    );
  }

  if (milestones.length === 0) {
    return (
      <div className="w-full relative rounded-2xl overflow-hidden border border-[#0c282d]/12 min-h-[400px] flex items-center justify-center bg-white shadow-xs">
        <p className="font-mono text-sm text-[#476f77]">
          No education journey records available
        </p>
      </div>
    );
  }

  const activeMilestone = milestones[selectedIdx] || milestones[0];
  const useWebGL = webGLSupported && !isLiteGraphics;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      aria-label="Interactive 3D education flight timeline"
      className="w-full relative rounded-2xl overflow-hidden border border-[#0c282d]/12 shadow-sm min-h-[640px] md:min-h-[700px] flex flex-col justify-between touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
      style={{ background: SKY_GRADIENT }}
    >
      {/* Top Header Bar */}
      <div className="relative z-20 px-5 py-4 flex items-center justify-between gap-4 pointer-events-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white/92 border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2] shadow-2xs">
            <Plane className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-medium text-sm text-[#0c282d]">
              Journey timeline
            </span>
            <span className="font-mono text-xs text-[#476f77] hidden sm:inline">
              · Sky corridor
            </span>
          </div>
        </div>

        {/* Quiet Telemetry Readout */}
        <div className="bg-white/95 border border-[#0c282d]/10 rounded-lg px-3 py-1.5 flex items-center gap-2.5 font-mono text-xs tabular-nums shadow-2xs">
          <span className="text-[#476f77] hidden sm:inline">
            {activeMilestone.period}
          </span>
          <span className="w-px h-3 bg-[#0c282d]/15 hidden sm:inline-block" />
          <span className="text-[#0c282d] font-medium">
            {String(selectedIdx + 1).padStart(2, '0')} /{' '}
            {String(milestones.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* 3D WebGL Canvas Layer */}
      <div className="absolute inset-0 z-0 w-full h-full cursor-grab active:cursor-grabbing">
        {useWebGL ? (
          hasEnteredView ? (
            <Canvas
              className="w-full h-full"
              style={{ width: '100%', height: '100%', display: 'block' }}
              camera={{ position: [0, 0.55, 4.2], fov: 48, near: 0.1, far: 220 }}
              dpr={[1, 1.25]}
              frameloop={isInView ? 'always' : 'never'}
              gl={{
                alpha: true,
                antialias: true,
                powerPreference: 'high-performance',
                preserveDrawingBuffer: false,
              }}
              role="img"
              aria-label="3D Origami Glider Flight Journey Timeline through education milestones"
            >
              <FrameloopWakeup isInView={isInView} />
              <ShaderPrecompiler />
              <fog attach="fog" args={['#E2F4F3', 24, 96]} />
              <hemisphereLight args={['#ffffff', '#b8e4ea', 1.2]} />
              <directionalLight position={[-8, 14, 10]} intensity={1.55} color="#fffdf8" />
              <directionalLight position={[10, 4, -12]} intensity={0.6} color="#bae6fd" />

              <FlightPhysicsController
                scrollRef={scrollRef}
                targetScrollRef={targetScrollRef}
                scrollVelocityRef={scrollVelocityRef}
                jumpTargetIdxRef={jumpTargetIdxRef}
                progressBarRef={progressBarRef}
                isPlaying={isPlaying && !reduceMotion}
                maxScroll={corridor.maxScroll}
                milestones={milestones}
                onMilestoneChange={setSelectedIdx}
              />

              <ManeuveringOrigamiGlider
                corridor={corridor}
                scrollRef={scrollRef}
                scrollVelocityRef={scrollVelocityRef}
                reduceMotion={reduceMotion}
              />

              <ArcticSkyWorld
                milestones={milestones}
                corridor={corridor}
                scrollRef={scrollRef}
                reduceMotion={reduceMotion}
              />
            </Canvas>
          ) : null
        ) : (
          <FlightTimelineFallback
            milestones={milestones}
            selectedIdx={selectedIdx}
            onSelect={handleSelectMilestone}
          />
        )}
      </div>

      {/* Bottom Control Islands */}
      {useWebGL && (
        <div className="relative z-20 px-4 sm:px-5 pb-4 sm:pb-5 w-full flex items-center justify-between gap-3 pointer-events-none flex-wrap">
          {/* Left Island: Flight Mode + Reset */}
          <div className="rounded-xl bg-white/95 border border-[#0c282d]/10 shadow-xs p-1.5 flex items-center gap-1.5 pointer-events-auto">
            <div className="flex items-center p-0.5 rounded-lg bg-[#E2F4F3]/70 border border-[#0c282d]/10">
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-label={isPlaying ? 'Pause Autoplay flight mode' : 'Enable Autoplay flight mode'}
                aria-pressed={isPlaying}
                disabled={reduceMotion}
                className={`flex items-center gap-1.5 h-8 px-3 rounded-md font-mono text-xs font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:opacity-40 ${
                  isPlaying
                    ? 'bg-[#0c282d] text-white'
                    : 'text-[#2d5f68] hover:text-[#0c282d] hover:bg-white/70'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>Autoplay</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying(false)}
                aria-label="Enable By Scroll flight mode"
                aria-pressed={!isPlaying}
                className={`flex items-center gap-1.5 h-8 px-3 rounded-md font-mono text-xs font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                  !isPlaying
                    ? 'bg-[#0c282d] text-white'
                    : 'text-[#2d5f68] hover:text-[#0c282d] hover:bg-white/70'
                }`}
              >
                <Mouse className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>By scroll</span>
              </button>
            </div>

            <Button
              size="sm"
              variant="ghost"
              onClick={handleResetDeparture}
              aria-label="Reset flight to departure"
              className="text-[#476f77] hover:text-[#0c282d] hover:bg-[#E2F4F3] font-mono text-xs rounded-lg h-8 w-8 p-0"
              title="Reset to departure"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            </Button>

            <span className="font-mono text-xs text-[#476f77] hidden md:inline pl-1 pr-2">
              {isPlaying ? 'Autoplay cruising' : 'Scroll or drag to fly'}
            </span>
          </div>

          {/* Right Island: Waypoint Jump Tabs */}
          <div className="rounded-xl bg-white/95 border border-[#0c282d]/10 shadow-xs p-1.5 flex items-center gap-1 overflow-x-auto max-w-full pointer-events-auto">
            {milestones.map((m, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMilestone(idx)}
                  aria-label={`Jump to Milestone ${m.order}: ${m.institution}`}
                  aria-current={isSelected ? 'step' : undefined}
                  className={`h-8 px-3 rounded-lg font-mono text-xs font-medium whitespace-nowrap transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer tabular-nums ${
                    isSelected
                      ? 'bg-[#0c282d] text-white'
                      : 'text-[#2d5f68] hover:text-[#0c282d] hover:bg-[#E2F4F3]/70'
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
      )}

      {/* Subtle Route Progress Track */}
      <div
        className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0c282d]/8 z-30 pointer-events-none"
        aria-hidden="true"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full bg-[#0891b2] origin-left"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
    </div>
  );
}
