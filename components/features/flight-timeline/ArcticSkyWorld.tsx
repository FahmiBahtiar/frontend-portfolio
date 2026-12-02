'use client';

import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  ARCTIC_PALETTE,
  sampleCorridorAtZ,
  type FlightCorridorData,
  type MilestoneRecord,
} from './types';

// ── 1024x480 Crisp Arctic Ice Card Texture (4x less VRAM & CPU than 2048x960) ─
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function useArcticCardTexture(milestone: MilestoneRecord, totalMilestones: number) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let cancelled = false;
    let activeTex: THREE.CanvasTexture | null = null;

    const renderCard = () => {
      if (cancelled) return;

      const W = 1024;
      const H = 480;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, W, H);

      const pad = 24;
      const cardX = pad;
      const cardY = pad;
      const cardW = W - pad * 2;
      const cardH = H - pad * 2;
      const radius = 19;

      // 1. Fast layered soft drop shadow (avoids expensive CPU shadowBlur)
      ctx.fillStyle = 'rgba(12, 40, 45, 0.045)';
      drawRoundedRect(ctx, cardX - 2, cardY + 8, cardW + 4, cardH + 2, radius + 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(12, 40, 45, 0.07)';
      drawRoundedRect(ctx, cardX, cardY + 4, cardW, cardH, radius);
      ctx.fill();

      // Crisp white card surface
      ctx.fillStyle = ARCTIC_PALETTE.surface;
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, radius);
      ctx.fill();

      // Quiet hairline border
      ctx.strokeStyle = 'rgba(12, 40, 45, 0.14)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, radius);
      ctx.stroke();

      // Subtle top-left cyan accent bar (signature detail)
      ctx.fillStyle = ARCTIC_PALETTE.accent;
      drawRoundedRect(ctx, cardX + 36, cardY, 58, 4, 2);
      ctx.fill();

      // 2. Header Row: Checkpoint dot + label + period (left) & status pill (right)
      const leftX = cardX + 36;
      const rightX = cardX + cardW - 36;
      const headerY = cardY + 43;

      ctx.fillStyle = ARCTIC_PALETTE.accent;
      ctx.beginPath();
      ctx.arc(leftX + 5, headerY, 5, 0, Math.PI * 2);
      ctx.fill();

      const cpLabel = `Checkpoint ${String(milestone.order).padStart(2, '0')}`;
      ctx.font = '500 18px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = ARCTIC_PALETTE.accent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cpLabel, leftX + 18, headerY);

      const cpWidth = ctx.measureText(cpLabel).width;
      ctx.fillStyle = ARCTIC_PALETTE.muted;
      ctx.font = '400 18px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`·  ${milestone.period}`, leftX + 18 + cpWidth + 11, headerY);

      // Quiet status pill on right
      const statusText = milestone.statusLabel;
      ctx.font = '500 16px "JetBrains Mono", ui-monospace, monospace';
      const statusW = ctx.measureText(statusText).width + 28;
      const statusX = rightX - statusW;
      const statusH = 29;
      ctx.fillStyle = ARCTIC_PALETTE.raised;
      drawRoundedRect(ctx, statusX, headerY - statusH / 2, statusW, statusH, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(12, 40, 45, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = ARCTIC_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.fillText(statusText, statusX + statusW / 2, headerY + 0.5);

      // Header hairline divider
      ctx.strokeStyle = 'rgba(12, 40, 45, 0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftX, cardY + 77);
      ctx.lineTo(rightX, cardY + 77);
      ctx.stroke();

      // 3. Main Content (left-aligned, balanced vertical rhythm)
      const maxTextW = rightX - leftX;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      let instSize = 42;
      ctx.font = `600 ${instSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      while (ctx.measureText(milestone.institution).width > maxTextW && instSize > 24) {
        instSize -= 1;
        ctx.font = `600 ${instSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      }
      ctx.fillStyle = ARCTIC_PALETTE.ink;
      ctx.fillText(milestone.institution, leftX, cardY + 138);

      // Degree / Program
      ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = ARCTIC_PALETTE.accent;
      ctx.fillText(milestone.degree, leftX, cardY + 177);

      // Description (clean wrapped lines)
      ctx.font = '400 21px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = ARCTIC_PALETTE.secondary;
      const words = milestone.description.split(/\s+/).filter(Boolean);
      const lines: string[] = [];
      let currentLine = '';
      for (const word of words) {
        const candidate = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(candidate).width <= maxTextW) {
          currentLine = candidate;
        } else {
          if (currentLine) lines.push(currentLine);
          currentLine = word;
        }
      }
      if (currentLine) lines.push(currentLine);

      const maxLines = 3;
      const visibleLines = lines.slice(0, maxLines);
      if (lines.length > maxLines && visibleLines[maxLines - 1]) {
        visibleLines[maxLines - 1] = `${visibleLines[maxLines - 1].replace(/[.,;:\s]+$/, '')}…`;
      }

      const lineHeight = 30;
      const descStartY = cardY + 231;
      visibleLines.forEach((line, idx) => {
        ctx.fillText(line, leftX, descStartY + idx * lineHeight);
      });

      // 4. Footer Row: Waypoint telemetry + step progress dots
      const footerDividerY = cardY + cardH - 68;
      ctx.strokeStyle = 'rgba(12, 40, 45, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftX, footerDividerY);
      ctx.lineTo(rightX, footerDividerY);
      ctx.stroke();

      const footerY = cardY + cardH - 34;
      ctx.font = '500 17px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = ARCTIC_PALETTE.muted;
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `WPT-${String(milestone.order).padStart(2, '0')}  ·  ${milestone.altitudeLabel}`,
        leftX,
        footerY
      );

      // Step progress indicator on bottom right
      const dotGap = 7;
      const activeW = 24;
      const dotW = 7;
      const dotH = 6;
      let totalDotsW = 0;
      for (let i = 0; i < totalMilestones; i++) {
        totalDotsW += i + 1 === milestone.order ? activeW : dotW;
        if (i < totalMilestones - 1) totalDotsW += dotGap;
      }

      let cursorX = rightX - totalDotsW;
      for (let i = 0; i < totalMilestones; i++) {
        const stepNum = i + 1;
        const isCurrent = stepNum === milestone.order;
        const isPast = stepNum < milestone.order;
        const w = isCurrent ? activeW : dotW;

        ctx.fillStyle = isCurrent
          ? ARCTIC_PALETTE.accent
          : isPast
            ? ARCTIC_PALETTE.iceCyan
            : 'rgba(12, 40, 45, 0.14)';
        drawRoundedRect(ctx, cursorX, footerY - dotH / 2, w, dotH, 3);
        ctx.fill();
        cursorX += w + dotGap;
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 4;
      tex.needsUpdate = true;

      if (activeTex) activeTex.dispose();
      activeTex = tex;
      setTexture(tex);
    };

    let timerId: number | undefined;
    const scheduleRender = () => {
      const delayMs = milestone.order > 2 ? (milestone.order - 2) * 32 : 0;
      if (delayMs > 0) {
        timerId = window.setTimeout(renderCard, delayMs);
      } else {
        renderCard();
      }
    };

    // Render once when fonts are already loaded; otherwise render immediately and refresh once ready
    if (!document.fonts || document.fonts.status === 'loaded') {
      scheduleRender();
    } else {
      scheduleRender();
      document.fonts.ready.then(() => {
        if (!cancelled) renderCard();
      });
    }

    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
      if (activeTex) activeTex.dispose();
    };
  }, [milestone, totalMilestones]);

  return texture;
}

interface SharedWaypointAssets {
  beaconGeo: THREE.OctahedronGeometry;
  beaconMat: THREE.MeshLambertMaterial;
  ringGeo: THREE.RingGeometry;
  ringMat: THREE.MeshBasicMaterial;
  tetherGeo: THREE.BufferGeometry;
  tetherMat: THREE.LineBasicMaterial;
  cardGeo: THREE.PlaneGeometry;
}

// ── Waypoint Beacon + Tether + 3D Milestone Card ─────────────────────────────
const WaypointMilestoneNode = memo(function WaypointMilestoneNode({
  milestone,
  totalMilestones,
  scrollRef,
  reduceMotion,
  assets,
}: {
  milestone: MilestoneRecord;
  totalMilestones: number;
  scrollRef: React.MutableRefObject<number>;
  reduceMotion: boolean;
  assets: SharedWaypointAssets;
}) {
  const cardGroupRef = useRef<THREE.Group>(null);
  const cardMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const lastRelDist = useRef<number>(Number.NaN);

  const cardTex = useArcticCardTexture(milestone, totalMilestones);

  const [wptX, wptY, wptZ] = milestone.waypointPos;
  const cardCenterY = 3.05;

  useFrame((state) => {
    const scrollZ = scrollRef.current || 0;
    const relDist = scrollZ + wptZ;

    if (beaconRef.current && !reduceMotion && relDist > -75 && relDist < 8) {
      beaconRef.current.rotation.y = state.clock.elapsedTime * 0.9 + milestone.order;
    }

    if (!cardGroupRef.current) return;
    if (Math.abs(relDist - lastRelDist.current) < 0.001) return;
    lastRelDist.current = relDist;

    const isVis = relDist > -68 && relDist < 5.5;
    cardGroupRef.current.visible = isVis;
    if (!isVis) return;

    let opacity = 1.0;
    let scale = 1.0;

    if (relDist < -34) {
      opacity = Math.max(0, (relDist - -68) / 34);
    } else if (relDist <= -3.5) {
      opacity = 1.0;
      scale = 1.0;
    } else if (relDist <= 3.0) {
      const t = (relDist - -3.5) / 6.5;
      scale = 1.0 + t * 0.26;
      opacity = Math.max(0, 1 - t * t);
    } else {
      opacity = 0;
    }

    cardGroupRef.current.scale.setScalar(scale);
    if (cardMatRef.current) cardMatRef.current.opacity = opacity;
  });

  return (
    <group position={[wptX, wptY, wptZ]}>
      {/* Waypoint Beacon sitting directly on the airway spline */}
      <mesh ref={beaconRef} geometry={assets.beaconGeo} material={assets.beaconMat} />

      {/* Horizontal waypoint ring (FrontSide single-pass) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={assets.ringGeo}
        material={assets.ringMat}
        matrixAutoUpdate={false}
        onUpdate={(self) => self.updateMatrix()}
      />

      {/* Vertical tether connecting beacon to card */}
      <lineSegments
        geometry={assets.tetherGeo}
        material={assets.tetherMat}
        matrixAutoUpdate={false}
        onUpdate={(self) => self.updateMatrix()}
      />

      {/* Floating 3D Milestone Card (FrontSide single-pass) */}
      <group ref={cardGroupRef} position={[0, cardCenterY, 0]}>
        {cardTex && (
          <mesh
            geometry={assets.cardGeo}
            matrixAutoUpdate={false}
            onUpdate={(self) => self.updateMatrix()}
          >
            <meshBasicMaterial
              ref={cardMatRef}
              map={cardTex}
              transparent
              toneMapped={false}
              side={THREE.FrontSide}
              depthWrite={true}
            />
          </mesh>
        )}
      </group>
    </group>
  );
});

// ── Sculpted Matte 3D Cumulus Clouds (Instanced) ─────────────────────────────
function buildCloudArchetype(seed: number): THREE.BufferGeometry {
  const puffBase = new THREE.IcosahedronGeometry(1, 1);
  const puffs = [
    { pos: [0, 0, 0], scale: [1.9, 1.05, 1.35] },
    { pos: [1.35, -0.08, 0.1], scale: [1.35, 0.85, 1.1] },
    { pos: [-1.35, -0.1, -0.08], scale: [1.3, 0.82, 1.05] },
    { pos: [0.5, 0.62, 0.18], scale: [1.2, 1.05, 1.05] },
    { pos: [-0.55, 0.52, -0.15], scale: [1.05, 0.92, 0.95] },
  ];

  const parts = puffs.map((p, idx) => {
    const g = puffBase.clone();
    const jitter = Math.sin(seed * 13 + idx * 7) * 0.12;
    g.scale(
      p.scale[0] * (1 + jitter),
      p.scale[1] * (1 + jitter * 0.4),
      p.scale[2] * (1 + jitter)
    );
    g.translate(p.pos[0], p.pos[1], p.pos[2]);
    return g;
  });

  puffBase.dispose();
  const merged = BufferGeometryUtils.mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

interface CloudInstanceSpec {
  position: [number, number, number];
  scale: number;
  geoIdx: number;
  driftSpeed: number;
  driftAmount: number;
  timeOffset: number;
}

const InstancedCloudLayer = memo(function InstancedCloudLayer({
  clouds,
  geometries,
  material,
  scrollRef,
  reduceMotion,
}: {
  clouds: CloudInstanceSpec[];
  geometries: THREE.BufferGeometry[];
  material: THREE.MeshLambertMaterial;
  scrollRef: React.MutableRefObject<number>;
  reduceMotion: boolean;
}) {
  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([null, null, null]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const buckets = useMemo(() => {
    const grouped: CloudInstanceSpec[][] = [[], [], []];
    for (const c of clouds) {
      grouped[c.geoIdx]?.push(c);
    }
    return grouped;
  }, [clouds]);

  // Initialize static matrices once on mount
  useEffect(() => {
    buckets.forEach((group, gIdx) => {
      const mesh = meshRefs.current[gIdx];
      if (!mesh || group.length === 0) return;
      for (let i = 0; i < group.length; i++) {
        const c = group[i];
        dummy.position.set(c.position[0], c.position[1], c.position[2]);
        dummy.scale.setScalar(c.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [buckets, dummy]);

  useFrame((state) => {
    if (reduceMotion) return;
    const t = state.clock.elapsedTime;
    const scrollZ = scrollRef.current || 0;

    for (let gIdx = 0; gIdx < buckets.length; gIdx++) {
      const mesh = meshRefs.current[gIdx];
      const group = buckets[gIdx];
      if (!mesh || group.length === 0) continue;

      let dirty = false;
      for (let i = 0; i < group.length; i++) {
        const c = group[i];
        const worldZ = scrollZ + c.position[2];
        if (worldZ > 8 || worldZ < -125) continue;

        dummy.position.set(
          c.position[0] + Math.sin(t * c.driftSpeed + c.timeOffset) * c.driftAmount,
          c.position[1] + Math.sin(t * c.driftSpeed * 0.7 + c.timeOffset + 1.1) * 0.12,
          c.position[2]
        );
        dummy.scale.setScalar(c.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        dirty = true;
      }
      if (dirty) {
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <>
      {buckets.map((group, gIdx) =>
        group.length > 0 ? (
          <instancedMesh
            key={gIdx}
            ref={(el) => {
              meshRefs.current[gIdx] = el;
            }}
            args={[geometries[gIdx], material, group.length]}
            frustumCulled={false}
          />
        ) : null
      )}
    </>
  );
});

// ── Seamless Faceted Arctic Valley & Mountain Ridges ─────────────────────────
function buildArcticTerrainGeometry(minZ: number, maxZ: number): THREE.BufferGeometry {
  const cols = 20;
  const rows = 40;
  const halfWidth = 36;

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const valleyCol = new THREE.Color('#D8EFF2');
  const slopeCol = new THREE.Color('#E6F6F7');
  const crestCol = new THREE.Color('#FFFFFF');
  const tmpCol = new THREE.Color();

  for (let r = 0; r <= rows; r++) {
    const tz = r / rows;
    const z = THREE.MathUtils.lerp(maxZ, minZ, tz);

    for (let c = 0; c <= cols; c++) {
      const tx = c / cols;
      const x = THREE.MathUtils.lerp(-halfWidth, halfWidth, tx);
      const absX = Math.abs(x);

      // Smooth flat central valley floor (|x| <= 6.5) rising gently into alpine flanks
      let y = -6.8;
      if (absX > 6.5) {
        const flankT = THREE.MathUtils.clamp((absX - 6.5) / (halfWidth - 6.5), 0, 1);
        const ridgeEnvelope = Math.sin(flankT * Math.PI * 0.82);
        const sideSign = x >= 0 ? 1 : -1;
        const wave1 = Math.sin(z * 0.08 + sideSign * 1.4 + c * 0.65);
        const wave2 = Math.cos(z * 0.17 - c * 1.1) * 0.45;
        const wave3 = Math.sin(z * 0.34 + c * 1.7) * 0.18;
        const rawHeight = Math.max(0, (wave1 + wave2 + wave3 + 1.6) * 0.5);
        y = -6.8 + rawHeight * ridgeEnvelope * 2.1;
      }

      positions.push(x, y, z);

      const hNorm = THREE.MathUtils.clamp((y + 6.8) / 4.2, 0, 1);
      if (hNorm < 0.45) {
        tmpCol.copy(valleyCol).lerp(slopeCol, hNorm / 0.45);
      } else {
        tmpCol.copy(slopeCol).lerp(crestCol, (hNorm - 0.45) / 0.55);
      }
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (cols + 1) + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

// ── Master 3D Sky World ──────────────────────────────────────────────────────
export const ArcticSkyWorld = memo(function ArcticSkyWorld({
  milestones,
  corridor,
  scrollRef,
  reduceMotion,
}: {
  milestones: MilestoneRecord[];
  corridor: FlightCorridorData;
  scrollRef: React.MutableRefObject<number>;
  reduceMotion: boolean;
}) {
  const worldGroupRef = useRef<THREE.Group>(null);

  const airwayPoints = useMemo(() => corridor.curve.getPoints(200), [corridor]);

  // Merge all airway distance ticks into a single LineSegments geometry (1 draw call)
  const airwayTicksGeo = useMemo(() => {
    const positions: number[] = [];
    const sample = { x: 0, y: 0, dxDz: 0, dyDz: 0 };
    for (let z = -7; z >= corridor.minZ + 6; z -= 9) {
      sampleCorridorAtZ(corridor, z, sample);
      positions.push(sample.x - 0.24, sample.y, z, sample.x + 0.24, sample.y, z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, [corridor]);

  const airwayTicksMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: ARCTIC_PALETTE.accent,
        transparent: true,
        opacity: 0.32,
      }),
    []
  );

  const sharedWaypointAssets = useMemo<SharedWaypointAssets>(() => {
    const tetherGeo = new THREE.BufferGeometry();
    tetherGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0.22, 0, 0, 0.62, 0], 3)
    );
    return {
      beaconGeo: new THREE.OctahedronGeometry(0.2, 0),
      beaconMat: new THREE.MeshLambertMaterial({
        color: ARCTIC_PALETTE.accent,
        emissive: ARCTIC_PALETTE.accent,
        emissiveIntensity: 0.25,
      }),
      ringGeo: new THREE.RingGeometry(0.36, 0.45, 24),
      ringMat: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
        side: THREE.FrontSide,
      }),
      tetherGeo,
      tetherMat: new THREE.LineBasicMaterial({
        color: ARCTIC_PALETTE.accent,
        transparent: true,
        opacity: 0.65,
      }),
      cardGeo: new THREE.PlaneGeometry(10.8, 5.06),
    };
  }, []);

  const cloudGeometries = useMemo(
    () => [buildCloudArchetype(1), buildCloudArchetype(2), buildCloudArchetype(3)],
    []
  );

  const cloudMaterial = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        color: '#ffffff',
        emissive: '#dff3f5',
        emissiveIntensity: 0.42,
      }),
    []
  );

  const terrainGeo = useMemo(
    () => buildArcticTerrainGeometry(corridor.minZ - 30, 14),
    [corridor.minZ]
  );

  useEffect(() => {
    return () => {
      airwayTicksGeo.dispose();
      airwayTicksMat.dispose();
      sharedWaypointAssets.beaconGeo.dispose();
      sharedWaypointAssets.beaconMat.dispose();
      sharedWaypointAssets.ringGeo.dispose();
      sharedWaypointAssets.ringMat.dispose();
      sharedWaypointAssets.tetherGeo.dispose();
      sharedWaypointAssets.tetherMat.dispose();
      sharedWaypointAssets.cardGeo.dispose();
      cloudGeometries.forEach((g) => g.dispose());
      cloudMaterial.dispose();
      terrainGeo.dispose();
    };
  }, [airwayTicksGeo, airwayTicksMat, sharedWaypointAssets, cloudGeometries, cloudMaterial, terrainGeo]);

  const cloudList = useMemo<CloudInstanceSpec[]>(() => {
    const list: CloudInstanceSpec[] = [];

    const spanZ = Math.abs(corridor.minZ) + 10;
    // 14 lateral corridor clouds (kept clear of center card lane & foreground)
    for (let i = 0; i < 14; i++) {
      const seed = i * 29 + 11;
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (11.8 + ((seed * 7) % 7) * 0.9);
      const y = -0.6 + ((seed * 13) % 5) * 0.95;
      const z = -((i * (spanZ / 14)) % spanZ) - 24;

      list.push({
        position: [x, y, z],
        scale: 0.8 + ((seed % 5) / 5) * 0.55,
        geoIdx: i % 3,
        driftSpeed: 0.22 + ((seed % 3) / 3) * 0.18,
        driftAmount: 0.35 + ((seed % 4) / 4) * 0.35,
        timeOffset: (seed % 10) * 0.628,
      });
    }

    // 6 high-altitude ceiling clouds (kept clear of top-left header & card silhouette)
    for (let j = 0; j < 6; j++) {
      const seed = j * 37 + 17;
      const z = -((j * (spanZ / 6)) % spanZ) - 30;
      const side = j % 2 === 0 ? 1 : -1;
      const x = side * (8.5 + ((seed * 5) % 5) * 0.9);
      const y = 8.2 + ((seed % 4) / 4) * 1.8;

      list.push({
        position: [x, y, z],
        scale: 0.85 + ((seed % 3) / 3) * 0.45,
        geoIdx: (j + 1) % 3,
        driftSpeed: 0.2 + ((seed % 3) / 3) * 0.15,
        driftAmount: 0.4 + ((seed % 3) / 3) * 0.3,
        timeOffset: (seed % 8) * 0.785,
      });
    }

    return list;
  }, [corridor.minZ]);

  useFrame(() => {
    if (worldGroupRef.current) {
      worldGroupRef.current.position.z = scrollRef.current || 0;
    }
  });

  return (
    <group ref={worldGroupRef}>
      {/* Curved Airway Spline + Soft Halo (offset & renderOrder prevent z-fighting) */}
      <group position={[0, -0.02, 0]}>
        <Line
          points={airwayPoints}
          color={ARCTIC_PALETTE.iceCyan}
          lineWidth={6}
          transparent
          opacity={0.24}
          depthWrite={false}
          renderOrder={1}
        />
      </group>
      <Line
        points={airwayPoints}
        color={ARCTIC_PALETTE.accent}
        lineWidth={2.2}
        transparent
        opacity={0.82}
        depthWrite={false}
        renderOrder={2}
      />

      {/* Merged Airway Distance Ticks (1 draw call) */}
      <lineSegments
        geometry={airwayTicksGeo}
        material={airwayTicksMat}
        matrixAutoUpdate={false}
        onUpdate={(self) => self.updateMatrix()}
      />

      {/* Waypoint Beacons & 3D Milestone Cards */}
      {milestones.map((m) => (
        <WaypointMilestoneNode
          key={m.id}
          milestone={m}
          totalMilestones={milestones.length}
          scrollRef={scrollRef}
          reduceMotion={reduceMotion}
          assets={sharedWaypointAssets}
        />
      ))}

      {/* Instanced Matte 3D Cumulus Clouds (3 draw calls total) */}
      <InstancedCloudLayer
        clouds={cloudList}
        geometries={cloudGeometries}
        material={cloudMaterial}
        scrollRef={scrollRef}
        reduceMotion={reduceMotion}
      />

      {/* Seamless Faceted Arctic Valley & Mountain Ridges */}
      <mesh
        geometry={terrainGeo}
        matrixAutoUpdate={false}
        onUpdate={(self) => self.updateMatrix()}
      >
        <meshLambertMaterial
          vertexColors
          emissive="#dff3f5"
          emissiveIntensity={0.58}
          flatShading
        />
      </mesh>
    </group>
  );
});
