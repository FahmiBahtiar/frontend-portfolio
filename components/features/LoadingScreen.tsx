'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { RefreshCw } from 'lucide-react';
import { Logo } from '@/components/ui/logo';

interface LoadingScreenProps {
  onComplete: () => void;
  onExitStart?: () => void;
  onRetry?: () => void;
  isApiLoaded?: boolean;
  isWarmingUp?: boolean;
  apiError?: string | null;
}

function OrbitalDots({ reduceMotion, isError }: { reduceMotion: boolean; isError: boolean }) {
  const dots = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * Math.PI * 2;
        const radius = 64;
        return {
          x: Number((Math.cos(angle) * radius).toFixed(2)),
          y: Number((Math.sin(angle) * radius).toFixed(2)),
          size: i % 2 === 0 ? 3.5 : 2,
          opacity: i % 2 === 0 ? 0.75 : 0.35,
        };
      }),
    []
  );

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center pointer-events-none"
      animate={reduceMotion || isError ? undefined : { rotate: 360 }}
      transition={reduceMotion || isError ? undefined : { duration: 16, repeat: Infinity, ease: 'linear' }}
      aria-hidden="true"
    >
      {dots.map((dot, i) => (
        <span
          key={i}
          className={`absolute rounded-full ${isError ? 'bg-red-500' : 'bg-[#0891b2]'}`}
          style={{
            width: `${dot.size}px`,
            height: `${dot.size}px`,
            opacity: isError ? dot.opacity * 0.6 : dot.opacity,
            transform: `translate(${dot.x}px, ${dot.y}px)`,
          }}
        />
      ))}
    </motion.div>
  );
}

function ProgressArc({ progress, isError }: { progress: number; isError: boolean }) {
  const radius = 54;
  const stroke = 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg
      className="absolute inset-0 m-auto -rotate-90"
      width="140"
      height="140"
      viewBox="0 0 140 140"
      aria-hidden="true"
    >
      <circle
        cx="70"
        cy="70"
        r={radius}
        fill="none"
        stroke="rgba(12, 40, 45, 0.1)"
        strokeWidth={stroke}
      />
      <circle
        cx="70"
        cy="70"
        r={radius}
        fill="none"
        stroke={isError ? '#dc2626' : '#0891b2'}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 120ms cubic-bezier(0.22, 1, 0.36, 1), stroke 200ms ease' }}
      />
    </svg>
  );
}

export function LoadingScreen({
  onComplete,
  onExitStart,
  onRetry,
  isApiLoaded = false,
  isWarmingUp = false,
  apiError = null,
}: LoadingScreenProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const [progress, setProgress] = useState(isApiLoaded ? 25 : 10);
  const [isExiting, setIsExiting] = useState(false);
  const hasError = Boolean(apiError);

  const loadingText = hasError
    ? 'Connection failed'
    : isWarmingUp
      ? 'Warming up server'
      : progress >= 95
        ? 'Ready'
        : progress >= 55
          ? 'Preparing workspace'
          : 'Initializing';

  useEffect(() => {
    if (hasError) return;

    if (!isApiLoaded) {
      const interval = window.setInterval(() => {
        setProgress((prev) => {
          if (isWarmingUp) {
            return prev >= 85 ? 65 : prev + 2;
          }
          if (prev >= 88) {
            window.clearInterval(interval);
            return 88;
          }
          return prev + 4;
        });
      }, 90);
      return () => window.clearInterval(interval);
    }

    // Fast, smooth sweep to 100% (~450ms total) when data is ready
    const intervalId = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        const delta = Math.max(8, Math.round((100 - prev) / 3));
        return Math.min(100, prev + delta);
      });
    }, 45);

    return () => window.clearInterval(intervalId);
  }, [isApiLoaded, isWarmingUp, hasError]);

  // Trigger exit fade cleanly outside state updaters (works even in background tabs)
  useEffect(() => {
    if (hasError || !isApiLoaded || progress < 100 || isExiting) return;
    const holdMs = reduceMotion ? 40 : 100;

    const exitTimer = window.setTimeout(() => {
      setIsExiting(true);
      onExitStart?.();
    }, holdMs);

    return () => window.clearTimeout(exitTimer);
  }, [hasError, isApiLoaded, progress, isExiting, reduceMotion, onExitStart]);

  // Unmount after CSS opacity fade completes
  useEffect(() => {
    if (!isExiting) return;
    const fadeMs = reduceMotion ? 40 : 300;
    const completeTimer = window.setTimeout(onComplete, fadeMs);
    return () => window.clearTimeout(completeTimer);
  }, [isExiting, reduceMotion, onComplete]);

  const handleRetryClick = () => {
    setProgress(15);
    onRetry?.();
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#E2F4F3] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role={hasError ? 'alert' : 'status'}
      aria-label={hasError ? 'Server connection error' : 'Loading portfolio'}
    >
      <div className="flex flex-col items-center gap-7 select-none px-6">
        {/* Orbital ring + progress arc + Logo */}
        <div className="relative w-[140px] h-[140px] flex items-center justify-center">
          <OrbitalDots reduceMotion={reduceMotion} isError={hasError} />
          <ProgressArc progress={hasError ? 100 : progress} isError={hasError} />
          <Logo size={48} />
        </div>

        {/* Identity */}
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-base font-medium text-[#0c282d] tracking-tight">
            Fahmi Bahtiar
          </p>
          <p className="text-xs font-mono text-[#476f77]">
            Portfolio
          </p>
        </div>

        {/* Status & Progress / Error */}
        <div className="flex flex-col items-center gap-3 w-64">
          <div
            className={`flex items-center w-full text-xs text-[#476f77] ${
              hasError ? 'justify-center' : 'justify-between max-w-48'
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: hasError ? '#dc2626' : '#0891b2' }}
              />
              <span className={hasError ? 'text-red-700 font-medium' : undefined}>
                {loadingText}
              </span>
            </span>
            {!hasError && (
              <span className="font-mono tabular-nums text-[#0c282d]">
                {progress.toFixed(0)}%
              </span>
            )}
          </div>

          {hasError && (
            <div className="flex flex-col items-center gap-4 text-center">
              <p className="text-xs text-[#2d5f68] leading-relaxed">
                {apiError}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={handleRetryClick}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0c282d] text-white text-xs font-medium hover:bg-[#163e46] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
                >
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Try again</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
