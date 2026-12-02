import * as THREE from 'three';
import type { Education } from '@/lib/types/admin';

export interface MilestoneRecord {
  id: string;
  order: number;
  fixCode: string;
  shortLabel: string;
  zDistance: number;
  targetScroll: number;
  waypointPos: [number, number, number];
  institution: string;
  degree: string;
  period: string;
  description: string;
  statusLabel: string;
  altitudeLabel: string;
  color: string;
}

export const FIRST_MILESTONE_Z = -15.5;
export const MILESTONE_STEP_Z = 36;

// Arctic Ice palette tokens (aligned with Page1Hero, Page2Portfolio, Page4, Page5)
export const ARCTIC_PALETTE = {
  ink: '#0c282d',
  secondary: '#2d5f68',
  muted: '#476f77',
  accent: '#0891b2',
  iceCyan: '#6FD4E1',
  softAqua: '#B9E7E6',
  frostWhite: '#E2F4F3',
  surface: '#FFFFFF',
  raised: '#F7FBFB',
} as const;

const WAYPOINT_X_OFFSETS = [0, 2.1, -2.0, 1.9, 0];

export function buildMilestones(educationRecords?: Education[]): MilestoneRecord[] {
  if (!educationRecords || educationRecords.length === 0) return [];

  const sorted = [...educationRecords].sort((a, b) => (a.order || 0) - (b.order || 0));
  const total = sorted.length;

  return sorted.map((record, idx) => {
    const order = record.order ?? idx + 1;
    const zDistance = FIRST_MILESTONE_Z - idx * MILESTONE_STEP_Z;
    const targetScroll = idx * MILESTONE_STEP_Z;

    const xOffset =
      idx === 0 || idx === total - 1
        ? 0
        : WAYPOINT_X_OFFSETS[idx % WAYPOINT_X_OFFSETS.length] ?? (idx % 2 === 0 ? -1.8 : 1.8);
    const yOffset = -0.45 + idx * 0.55;

    const codePrefix = String(order).padStart(2, '0');
    const instWords = record.institution ? record.institution.trim().split(/\s+/) : ['Step'];
    const firstWord = instWords[0] || 'Step';
    const shortWord = firstWord.slice(0, 8);

    const degreeWords = record.degree ? record.degree.trim().split(/\s+/) : ['STEP'];
    const codeWord = degreeWords[0] ? degreeWords[0].slice(0, 5).toUpperCase() : 'STEP';

    const flightLevel = 40 + idx * 85;
    const statusLabel = record.gpa?.trim() || (idx === total - 1 ? 'In progress' : 'Completed');

    return {
      id: record.id || `m${idx + 1}`,
      order,
      fixCode: `${codePrefix} ${codeWord}`,
      shortLabel: shortWord,
      zDistance,
      targetScroll,
      waypointPos: [xOffset, yOffset, zDistance],
      institution: record.institution?.trim() || '',
      degree: record.degree?.trim() || '',
      period: record.period?.trim() || '',
      description: record.description?.trim() || '',
      statusLabel,
      altitudeLabel: `FL${String(flightLevel).padStart(3, '0')}`,
      color: ARCTIC_PALETTE.accent,
    };
  });
}

export interface CurveSample {
  z: number;
  x: number;
  y: number;
  dxDz: number; // lateral slope as moving forward (-Z)
  dyDz: number; // climb slope as moving forward (-Z)
}

export interface FlightCorridorData {
  curve: THREE.CatmullRomCurve3;
  samples: CurveSample[];
  minZ: number;
  maxZ: number;
  maxScroll: number;
}

export function buildFlightCorridor(milestones: MilestoneRecord[]): FlightCorridorData {
  const lastIdx = Math.max(0, milestones.length - 1);
  const lastZ = milestones[lastIdx]?.zDistance ?? FIRST_MILESTONE_Z;
  const lastY = milestones[lastIdx]?.waypointPos[1] ?? 0;

  const controlPoints: THREE.Vector3[] = [
    new THREE.Vector3(0, -0.52, -4.5),
    new THREE.Vector3(0, -0.48, -8),
    ...milestones.map((m) => new THREE.Vector3(...m.waypointPos)),
    new THREE.Vector3(0, lastY + 0.65, lastZ - 28),
  ];

  const curve = new THREE.CatmullRomCurve3(controlPoints, false, 'catmullrom', 0.45);

  // Pre-sample dense points and index by Z for O(1) lookup
  const rawPoints = curve.getPoints(480);
  const samples: CurveSample[] = rawPoints.map((pt, i) => {
    const prev = rawPoints[Math.max(0, i - 1)];
    const next = rawPoints[Math.min(rawPoints.length - 1, i + 1)];
    const dz = prev.z - next.z; // positive when moving forward (-Z)
    const safeDz = Math.abs(dz) > 0.0001 ? dz : 0.0001;
    return {
      z: pt.z,
      x: pt.x,
      y: pt.y,
      dxDz: (next.x - prev.x) / safeDz,
      dyDz: (next.y - prev.y) / safeDz,
    };
  });

  // Ensure descending Z order for binary search
  samples.sort((a, b) => b.z - a.z);

  const maxZ = samples[0]?.z ?? 8;
  const minZ = samples[samples.length - 1]?.z ?? lastZ - 28;
  const maxScroll = lastIdx * MILESTONE_STEP_Z + 18;

  return { curve, samples, minZ, maxZ, maxScroll };
}

export function sampleCorridorAtZ(
  corridor: FlightCorridorData,
  targetZ: number,
  out: { x: number; y: number; dxDz: number; dyDz: number }
): void {
  const { samples } = corridor;
  if (samples.length === 0) {
    out.x = 0;
    out.y = 0;
    out.dxDz = 0;
    out.dyDz = 0;
    return;
  }

  if (targetZ >= samples[0].z) {
    out.x = samples[0].x;
    out.y = samples[0].y;
    out.dxDz = samples[0].dxDz;
    out.dyDz = samples[0].dyDz;
    return;
  }

  const last = samples[samples.length - 1];
  if (targetZ <= last.z) {
    out.x = last.x;
    out.y = last.y;
    out.dxDz = last.dxDz;
    out.dyDz = last.dyDz;
    return;
  }

  // Binary search on descending z
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].z >= targetZ) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const a = samples[lo];
  const b = samples[hi];
  const span = a.z - b.z;
  const t = span > 0.0001 ? (a.z - targetZ) / span : 0;

  out.x = a.x + (b.x - a.x) * t;
  out.y = a.y + (b.y - a.y) * t;
  out.dxDz = a.dxDz + (b.dxDz - a.dxDz) * t;
  out.dyDz = a.dyDz + (b.dyDz - a.dyDz) * t;
}
