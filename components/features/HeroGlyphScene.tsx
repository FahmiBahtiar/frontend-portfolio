'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useIsLiteGraphics } from '@/components/providers/GraphicsModeProvider';
import { motionTokens } from '@/lib/motion-tokens';

export interface HeroTelemetryCallout {
  id: string;
  label: string;
  value: string;
  subvalue?: string;
  isLive?: boolean;
}

interface HeroGlyphSceneProps {
  callouts: HeroTelemetryCallout[];
  isReady?: boolean;
}

interface GlyphCell {
  x: number;
  y: number;
  charIdx: number;
  colorIdx: number;
  alpha: number;
  seed: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedTri {
  pts: Array<{ x: number; y: number; z: number }>;
  avgZ: number;
  light: number;
  isSunlit: boolean;
}

interface SceneLandmarks {
  nose: { x: number; y: number };
  wing: { x: number; y: number };
  contrail: { x: number; y: number };
  ridge: { x: number; y: number };
}

const GLYPH_CHARS = ' .·:-=+/<>01';
const PALETTE_COLORS = ['#0c282d', '#0891b2', '#0e7490', '#2d5f68'] as const;
const CELL_SIZE = 7;
const TARGET_FPS = 8;

const CALLOUT_BOXES: Array<{
  boxClass: string;
  lineToX: number;
  lineToY: number;
}> = [
  { boxClass: 'top-[2%] left-[2%]', lineToX: 0.22, lineToY: 0.15 },
  { boxClass: 'top-[2%] right-[2%]', lineToX: 0.78, lineToY: 0.15 },
  { boxClass: 'bottom-[3%] left-[2%]', lineToX: 0.24, lineToY: 0.83 },
  { boxClass: 'bottom-[3%] right-[2%]', lineToX: 0.78, lineToY: 0.83 },
];

const DEFAULT_LANDMARKS: SceneLandmarks = {
  nose: { x: 0.34, y: 0.34 },
  wing: { x: 0.64, y: 0.42 },
  contrail: { x: 0.46, y: 0.66 },
  ridge: { x: 0.78, y: 0.59 },
};

/**
 * Pre-bakes a multi-row colored glyph atlas once per build so drawFrame never
 * needs per-cell `source-in` compositing or `fillRect` calls.
 */
function buildColoredGlyphAtlas(fontFamily: string, dpr: number): HTMLCanvasElement {
  const cellPx = Math.round(CELL_SIZE * dpr);
  const atlas = document.createElement('canvas');
  atlas.width = cellPx * GLYPH_CHARS.length;
  atlas.height = cellPx * PALETTE_COLORS.length;
  const ctx = atlas.getContext('2d');
  if (!ctx) return atlas;

  ctx.font = `500 ${Math.round((CELL_SIZE + 1) * dpr)}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let row = 0; row < PALETTE_COLORS.length; row++) {
    ctx.fillStyle = PALETTE_COLORS[row];
    const cy = row * cellPx + cellPx / 2 + 0.5 * dpr;
    for (let col = 0; col < GLYPH_CHARS.length; col++) {
      ctx.fillText(GLYPH_CHARS[col], col * cellPx + cellPx / 2, cy);
    }
  }
  return atlas;
}

function rotatePoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = p.y * cosX - p.z * sinX;
  const z1 = p.y * sinX + p.z * cosX;

  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = p.x * cosY + z1 * sinY;
  const z2 = -p.x * sinY + z1 * cosY;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  const x3 = x2 * cosZ - y1 * sinZ;
  const y3 = x2 * sinZ + y1 * cosZ;

  return { x: x3, y: y3, z: z2 };
}

function projectOrigamiPlane(
  width: number,
  height: number
): { tris: ProjectedTri[]; nosePt: { x: number; y: number }; wingPt: { x: number; y: number }; tailPt: { x: number; y: number } } {
  const nose: Vec3 = { x: 0, y: 0.04, z: -1.75 };
  const valleyMid: Vec3 = { x: 0, y: 0.08, z: -0.45 };
  const valleyTail: Vec3 = { x: 0, y: 0.05, z: 0.72 };
  const keelMid: Vec3 = { x: 0, y: -0.28, z: -0.22 };
  const keelTail: Vec3 = { x: 0, y: -0.32, z: 0.66 };

  const ridgeMidL: Vec3 = { x: -0.18, y: 0.16, z: -0.45 };
  const ridgeTailL: Vec3 = { x: -0.34, y: 0.15, z: 0.70 };
  const ridgeMidR: Vec3 = { x: 0.18, y: 0.16, z: -0.45 };
  const ridgeTailR: Vec3 = { x: 0.34, y: 0.15, z: 0.70 };

  const leL: Vec3 = { x: -0.92, y: 0.06, z: -0.12 };
  const wingL: Vec3 = { x: -1.34, y: 0.08, z: 0.56 };
  const tipL: Vec3 = { x: -1.44, y: 0.26, z: 0.68 };

  const leR: Vec3 = { x: 0.92, y: 0.06, z: -0.12 };
  const wingR: Vec3 = { x: 1.34, y: 0.08, z: 0.56 };
  const tipR: Vec3 = { x: 1.44, y: 0.26, z: 0.68 };

  const rawTris: Array<[Vec3, Vec3, Vec3]> = [
    [nose, keelMid, valleyMid],
    [valleyMid, keelMid, keelTail],
    [valleyMid, keelTail, valleyTail],
    [nose, valleyMid, keelMid],
    [valleyMid, keelTail, keelMid],
    [valleyMid, valleyTail, keelTail],
    [nose, valleyMid, ridgeMidL],
    [valleyMid, valleyTail, ridgeTailL],
    [valleyMid, ridgeTailL, ridgeMidL],
    [nose, ridgeMidR, valleyMid],
    [valleyMid, ridgeTailR, valleyTail],
    [valleyMid, ridgeMidR, ridgeTailR],
    [nose, ridgeMidL, leL],
    [ridgeMidL, ridgeTailL, wingL],
    [ridgeMidL, wingL, leL],
    [nose, leR, ridgeMidR],
    [ridgeMidR, wingR, ridgeTailR],
    [ridgeMidR, leR, wingR],
    [leL, wingL, tipL],
    [leR, tipR, wingR],
  ];

  const rx = 0.24;
  const ry = 0.64;
  const rz = -0.06;
  const sun: Vec3 = { x: -0.45, y: 0.82, z: 0.35 };
  const sunLen = Math.hypot(sun.x, sun.y, sun.z);
  const sx = sun.x / sunLen;
  const sy = sun.y / sunLen;
  const sz = sun.z / sunLen;

  const scale = Math.min(width, height) * 0.29;
  const cx = width * 0.52;
  const cy = height * 0.42;
  const camDist = 4.6;

  const project = (v: Vec3) => {
    const r = rotatePoint(v, rx, ry, rz);
    const p = camDist / (camDist - r.z);
    return {
      x: cx + r.x * scale * p,
      y: cy - r.y * scale * p,
      z: r.z,
    };
  };

  const projected: ProjectedTri[] = rawTris.map(([a, b, c]) => {
    const ra = rotatePoint(a, rx, ry, rz);
    const rb = rotatePoint(b, rx, ry, rz);
    const rc = rotatePoint(c, rx, ry, rz);

    const ux = rb.x - ra.x;
    const uy = rb.y - ra.y;
    const uz = rb.z - ra.z;
    const vx = rc.x - ra.x;
    const vy = rc.y - ra.y;
    const vz = rc.z - ra.z;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    const dot = Math.abs((nx / nLen) * sx + (ny / nLen) * sy + (nz / nLen) * sz);

    const pa = project(a);
    const pb = project(b);
    const pc = project(c);

    return {
      pts: [pa, pb, pc],
      avgZ: (ra.z + rb.z + rc.z) / 3,
      light: dot,
      isSunlit: dot > 0.62,
    };
  });

  projected.sort((t1, t2) => t1.avgZ - t2.avgZ);

  const nosePt = project(nose);
  const wingPt = project({ x: 0.45, y: 0.05, z: -0.95 });
  const tailPt = project(valleyTail);

  return { tris: projected, nosePt, wingPt, tailPt };
}

function paintSceneBuffer(
  width: number,
  height: number
): { pixels: Uint8ClampedArray; sunlitPolys: ProjectedTri[]; landmarks: SceneLandmarks } {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      pixels: new Uint8ClampedArray(width * height * 4),
      sunlitPolys: [],
      landmarks: DEFAULT_LANDMARKS,
    };
  }

  ctx.clearRect(0, 0, width, height);

  const px = (nx: number) => nx * width;
  const py = (ny: number) => ny * height;

  // 1. Soft layered cumulus clouds behind the plane
  const drawCloud = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    const puffs = [
      [0, 0, 1, 1],
      [-0.55, 0.18, 0.68, 0.72],
      [0.58, 0.16, 0.72, 0.74],
      [-0.22, -0.32, 0.62, 0.68],
      [0.26, -0.26, 0.58, 0.64],
    ];
    ctx.fillStyle = `rgba(70, 95, 210, ${alpha})`;
    for (const [ox, oy, sx, sy] of puffs) {
      ctx.beginPath();
      ctx.ellipse(
        px(cx) + ox * px(rx),
        py(cy) + oy * py(ry),
        px(rx) * sx,
        py(ry) * sy,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  };

  drawCloud(0.28, 0.54, 0.14, 0.09, 0.26);
  drawCloud(0.78, 0.46, 0.16, 0.10, 0.28);

  // 2. Sweeping alpine mountain ridge across the lower horizon
  ctx.beginPath();
  ctx.moveTo(px(0.06), py(0.90));
  ctx.lineTo(px(0.22), py(0.78));
  ctx.lineTo(px(0.36), py(0.83));
  ctx.lineTo(px(0.52), py(0.70));
  ctx.lineTo(px(0.66), py(0.75));
  ctx.lineTo(px(0.82), py(0.63));
  ctx.lineTo(px(0.94), py(0.72));
  ctx.lineTo(px(0.98), py(0.68));
  ctx.lineTo(px(0.98), py(0.94));
  ctx.lineTo(px(0.06), py(0.94));
  ctx.closePath();
  ctx.fillStyle = 'rgba(120, 125, 165, 0.48)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(px(0.82), py(0.63));
  ctx.lineTo(px(0.94), py(0.72));
  ctx.lineTo(px(0.98), py(0.68));
  ctx.lineTo(px(0.98), py(0.94));
  ctx.lineTo(px(0.70), py(0.94));
  ctx.closePath();
  ctx.fillStyle = 'rgba(180, 175, 95, 0.68)';
  ctx.fill();

  // 3. 3D-projected origami paper plane + contrail anchored to its tail
  const { tris, nosePt, wingPt, tailPt } = projectOrigamiPlane(width, height);

  const trailEndX = px(0.34);
  const trailEndY = py(0.74);
  const trailCtrlX = (tailPt.x + trailEndX) * 0.5 + px(0.08);
  const trailCtrlY = (tailPt.y + trailEndY) * 0.5 + py(0.04);

  ctx.beginPath();
  ctx.moveTo(tailPt.x, tailPt.y);
  ctx.quadraticCurveTo(trailCtrlX, trailCtrlY, trailEndX, trailEndY);
  ctx.strokeStyle = 'rgba(245, 155, 245, 0.88)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  for (const tri of tris) {
    ctx.beginPath();
    ctx.moveTo(tri.pts[0].x, tri.pts[0].y);
    ctx.lineTo(tri.pts[1].x, tri.pts[1].y);
    ctx.lineTo(tri.pts[2].x, tri.pts[2].y);
    ctx.closePath();

    const shade = Math.round(235 - tri.light * 125);
    const cyan = tri.isSunlit ? 235 : 75;
    ctx.fillStyle = `rgba(255, ${shade}, ${cyan}, 0.96)`;
    ctx.fill();

    ctx.strokeStyle = tri.isSunlit ? 'rgba(255, 185, 245, 0.95)' : 'rgba(255, 245, 40, 0.95)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Soft edge fade so the glyph field dissolves cleanly into #E2F4F3
  ctx.globalCompositeOperation = 'destination-in';
  const horizFade = ctx.createLinearGradient(0, 0, width, 0);
  horizFade.addColorStop(0, 'rgba(0,0,0,0)');
  horizFade.addColorStop(0.14, 'rgba(0,0,0,1)');
  horizFade.addColorStop(0.92, 'rgba(0,0,0,1)');
  horizFade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = horizFade;
  ctx.fillRect(0, 0, width, height);

  const vertFade = ctx.createLinearGradient(0, 0, 0, height);
  vertFade.addColorStop(0, 'rgba(0,0,0,0.2)');
  vertFade.addColorStop(0.12, 'rgba(0,0,0,1)');
  vertFade.addColorStop(0.84, 'rgba(0,0,0,1)');
  vertFade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = vertFade;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'source-over';

  // Midpoint of quadratic contrail curve (t = 0.5)
  const contrailMidX = 0.25 * tailPt.x + 0.5 * trailCtrlX + 0.25 * trailEndX;
  const contrailMidY = 0.25 * tailPt.y + 0.5 * trailCtrlY + 0.25 * trailEndY;

  return {
    pixels: ctx.getImageData(0, 0, width, height).data,
    sunlitPolys: tris.filter((t) => t.isSunlit),
    landmarks: {
      nose: { x: nosePt.x / width, y: nosePt.y / height },
      wing: { x: wingPt.x / width, y: wingPt.y / height },
      contrail: { x: contrailMidX / width, y: contrailMidY / height },
      ridge: { x: 0.82, y: 0.68 },
    },
  };
}

export function HeroGlyphScene({ callouts, isReady = true }: HeroGlyphSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [landmarks, setLandmarks] = useState<SceneLandmarks>(DEFAULT_LANDMARKS);
  const [inView, setInView] = useState(true);
  const reduceMotion = Boolean(useReducedMotion());
  const isLiteGraphics = useIsLiteGraphics();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let isVisible = true;
    let animatedCells: GlyphCell[] = [];
    let atlas: HTMLCanvasElement | null = null;
    let staticLayer: HTMLCanvasElement | null = null;
    let cssWidth = 0;
    let cssHeight = 0;
    let cellPx = CELL_SIZE;

    const buildScene = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(280, Math.floor(rect.width));
      const nextH = Math.max(240, Math.floor(rect.height));
      if (nextW === cssWidth && nextH === cssHeight && staticLayer) return;

      cssWidth = nextW;
      cssHeight = nextH;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cellPx = Math.round(CELL_SIZE * dpr);
      canvas.width = cssWidth * dpr;
      canvas.height = cssHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.floor(cssWidth / CELL_SIZE);
      const rows = Math.floor(cssHeight / CELL_SIZE);
      if (cols <= 0 || rows <= 0) return;

      const computedMono =
        getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() ||
        'ui-monospace, monospace';
      atlas = buildColoredGlyphAtlas(computedMono, dpr);

      staticLayer = document.createElement('canvas');
      staticLayer.width = cssWidth * dpr;
      staticLayer.height = cssHeight * dpr;
      const staticCtx = staticLayer.getContext('2d');
      if (!staticCtx) return;
      staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const scene = paintSceneBuffer(cols, rows);
      setLandmarks((prev) => {
        const next = scene.landmarks;
        if (
          Math.abs(prev.nose.x - next.nose.x) < 0.003 &&
          Math.abs(prev.nose.y - next.nose.y) < 0.003 &&
          Math.abs(prev.wing.x - next.wing.x) < 0.003 &&
          Math.abs(prev.contrail.x - next.contrail.x) < 0.003
        ) {
          return prev;
        }
        return next;
      });

      // Bake sunlit wing backing once onto staticLayer
      if (scene.sunlitPolys.length > 0) {
        staticCtx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        for (const tri of scene.sunlitPolys) {
          staticCtx.beginPath();
          staticCtx.moveTo(tri.pts[0].x * CELL_SIZE, tri.pts[0].y * CELL_SIZE);
          staticCtx.lineTo(tri.pts[1].x * CELL_SIZE, tri.pts[1].y * CELL_SIZE);
          staticCtx.lineTo(tri.pts[2].x * CELL_SIZE, tri.pts[2].y * CELL_SIZE);
          staticCtx.closePath();
          staticCtx.fill();
        }
      }

      const pixels = scene.pixels;
      const nextAnimated: GlyphCell[] = [];

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const idx = (y * cols + x) * 4;
          const alpha = pixels[idx + 3] / 255;
          if (alpha < 0.08) continue;

          const surface = pixels[idx];
          const shade = pixels[idx + 1] / 255;
          const cyanWeight = pixels[idx + 2] / 255;

          const density = Math.min(1, shade * alpha);
          const charIdx = Math.min(
            GLYPH_CHARS.length - 1,
            Math.max(1, Math.floor(density * (GLYPH_CHARS.length - 1)))
          );

          let colorIdx = 0; // #0c282d
          if (cyanWeight > 0.72) {
            colorIdx = 1; // #0891b2
          } else if (cyanWeight > 0.45) {
            colorIdx = 2; // #0e7490
          } else if (surface < 150) {
            colorIdx = 3; // #2d5f68
          }

          const cellAlpha = Math.min(0.95, 0.24 + alpha * 0.7);
          const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          // ~9% of aircraft/contrail cells shimmer so per-frame work stays < 1ms
          const isAnimated =
            (surface >= 240 || cyanWeight > 0.65) && (x * 7 + y * 13) % 11 === 0;

          if (isAnimated) {
            nextAnimated.push({ x, y, charIdx, colorIdx, alpha: cellAlpha, seed });
          } else {
            staticCtx.globalAlpha = cellAlpha;
            staticCtx.drawImage(
              atlas,
              charIdx * cellPx,
              colorIdx * cellPx,
              cellPx,
              cellPx,
              x * CELL_SIZE,
              y * CELL_SIZE,
              CELL_SIZE,
              CELL_SIZE
            );
          }
        }
      }
      staticCtx.globalAlpha = 1;
      animatedCells = nextAnimated;
    };

    const drawFrame = (step: number) => {
      if (!atlas || !staticLayer) return;
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      ctx.globalAlpha = 1;
      ctx.drawImage(staticLayer, 0, 0, cssWidth, cssHeight);

      for (let i = 0; i < animatedCells.length; i++) {
        const c = animatedCells[i];
        let pick = c.charIdx;
        if (step > 0 && !reduceMotion && !isLiteGraphics) {
          const wave = Math.sin(c.seed + step * 0.65);
          if (wave > 0.85) {
            pick = Math.min(GLYPH_CHARS.length - 1, pick + 1);
          } else if (wave < -0.85) {
            pick = Math.max(1, pick - 1);
          }
        }

        ctx.globalAlpha = c.alpha;
        ctx.drawImage(
          atlas,
          pick * cellPx,
          c.colorIdx * cellPx,
          cellPx,
          cellPx,
          c.x * CELL_SIZE,
          c.y * CELL_SIZE,
          CELL_SIZE,
          CELL_SIZE
        );
      }
      ctx.globalAlpha = 1;
    };

    buildScene();
    drawFrame(0);

    const resizeObserver = new ResizeObserver(() => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        buildScene();
        drawFrame(0);
      }, 100);
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        setInView(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    let lastTime = 0;
    let step = 0;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (!isVisible || reduceMotion || isLiteGraphics) return;
      if (now - lastTime < 1000 / TARGET_FPS) return;
      lastTime = now;
      drawFrame(++step);
    };

    if (!reduceMotion && !isLiteGraphics) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
    };
  }, [reduceMotion, isLiteGraphics]);

  const show = isReady || reduceMotion;
  const shouldFloat = show && inView && !reduceMotion && !isLiteGraphics;

  return (
    <div className="relative w-full flex flex-col gap-4">
      {/* Glyph Canvas Stage */}
      <div
        ref={containerRef}
        className="relative w-full h-[240px] sm:h-[340px] lg:h-[480px] select-none"
      >
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
          animate={
            shouldFloat
              ? { opacity: 1, scale: 1, y: [0, -5, 0] }
              : show
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.97 }
          }
          transition={
            shouldFloat
              ? {
                  opacity: { duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth },
                  scale: { duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth },
                  y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
                }
              : { duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }
          }
          className="relative z-[1] w-full h-full"
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="w-full h-full block"
          />
        </motion.div>

        {/* Leader lines connecting callout tags to exact projected landmarks (desktop) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="hidden lg:block pointer-events-none absolute inset-0 z-[2] w-full h-full"
        >
          {[landmarks.nose, landmarks.wing, landmarks.contrail, landmarks.ridge].map((pt, idx) => {
            const box = CALLOUT_BOXES[idx];
            const callout = callouts[idx];
            if (!box || !callout) return null;
            return (
              <g key={callout.id}>
                <motion.line
                  x1={pt.x * 100}
                  y1={pt.y * 100}
                  x2={box.lineToX * 100}
                  y2={box.lineToY * 100}
                  stroke="#0891b2"
                  strokeOpacity="0.5"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                  initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
                  animate={show ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                  transition={{
                    duration: motionTokens.duration.normal,
                    delay: 0.22 + idx * 0.06,
                    ease: motionTokens.easing.smooth,
                  }}
                />
                <motion.rect
                  x={pt.x * 100 - 0.55}
                  y={pt.y * 100 - 0.55}
                  width="1.1"
                  height="1.1"
                  fill="#0891b2"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={show ? { opacity: 1 } : { opacity: 0 }}
                  transition={{
                    duration: motionTokens.duration.fast,
                    delay: 0.18 + idx * 0.06,
                  }}
                />
              </g>
            );
          })}
        </svg>

        {/* Pinned Telemetry Callouts (Desktop overlay) */}
        <div className="hidden lg:block pointer-events-none absolute inset-0 z-[3]">
          {callouts.slice(0, 4).map((callout, idx) => {
            const box = CALLOUT_BOXES[idx];
            if (!box) return null;
            return (
              <motion.div
                key={callout.id}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                transition={{
                  duration: motionTokens.duration.normal,
                  delay: 0.26 + idx * 0.06,
                  ease: motionTokens.easing.smooth,
                }}
                className={`absolute ${box.boxClass} max-w-[46%] rounded-lg bg-white/95 border border-[#0c282d]/12 px-3 py-2 shadow-xs`}
              >
                <div className="flex items-center justify-between gap-3 mb-0.5">
                  <span className="text-[11px] font-mono text-[#476f77] truncate">
                    {callout.label}
                  </span>
                  {callout.isLive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                  )}
                </div>
                <p className="text-xs font-medium text-[#0c282d] leading-snug truncate">
                  {callout.value}
                </p>
                {callout.subvalue && (
                  <p className="text-[11px] font-mono tabular-nums text-[#0e7490] mt-0.5 truncate">
                    {callout.subvalue}
                  </p>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Compact Telemetry Grid (Mobile & Tablet) */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:hidden">
        {callouts.slice(0, 4).map((callout, idx) => (
          <motion.div
            key={callout.id}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={{
              duration: motionTokens.duration.normal,
              delay: 0.22 + idx * 0.05,
              ease: motionTokens.easing.smooth,
            }}
            className="rounded-lg bg-white border border-[#0c282d]/10 px-3.5 py-2.5"
          >
            <dt className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#476f77] mb-0.5">
              <span>{callout.label}</span>
              {callout.isLive && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
              )}
            </dt>
            <dd className="text-xs font-medium text-[#0c282d]">
              {callout.value}
            </dd>
            {callout.subvalue && (
              <dd className="text-[11px] font-mono tabular-nums text-[#0e7490] mt-0.5">
                {callout.subvalue}
              </dd>
            )}
          </motion.div>
        ))}
      </dl>
    </div>
  );
}
