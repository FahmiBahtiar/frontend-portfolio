'use client';

import React, { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ARCTIC_PALETTE,
  sampleCorridorAtZ,
  type FlightCorridorData,
} from './types';

function buildOrigamiDartGeometry(): THREE.BufferGeometry {
  // Vertices for an authentic folded origami dart with upturned winglets and V-keel
  const nose = [0, 0.02, -1.65];
  const valleyMid = [0, 0.06, -0.45];
  const valleyTail = [0, 0.04, 0.58];
  const keelMid = [0, -0.18, -0.25];
  const keelTail = [0, -0.2, 0.52];

  const ridgeMidL = [-0.16, 0.15, -0.45];
  const ridgeTailL = [-0.32, 0.14, 0.56];
  const ridgeMidR = [0.16, 0.15, -0.45];
  const ridgeTailR = [0.32, 0.14, 0.56];

  const leL = [-0.88, 0.05, -0.15];
  const wingL = [-1.22, 0.06, 0.42];
  const tipL = [-1.32, 0.22, 0.52];

  const leR = [0.88, 0.05, -0.15];
  const wingR = [1.22, 0.06, 0.42];
  const tipR = [1.32, 0.22, 0.52];

  const tris: number[][] = [
    // Left keel wall
    nose, keelMid, valleyMid,
    valleyMid, keelMid, keelTail,
    valleyMid, keelTail, valleyTail,
    // Right keel wall
    nose, valleyMid, keelMid,
    valleyMid, keelTail, keelMid,
    valleyMid, valleyTail, keelTail,
    // Left inner deck
    nose, valleyMid, ridgeMidL,
    valleyMid, valleyTail, ridgeTailL,
    valleyMid, ridgeTailL, ridgeMidL,
    // Right inner deck
    nose, ridgeMidR, valleyMid,
    valleyMid, ridgeTailR, valleyTail,
    valleyMid, ridgeMidR, ridgeTailR,
    // Left main wing
    nose, ridgeMidL, leL,
    ridgeMidL, ridgeTailL, wingL,
    ridgeMidL, wingL, leL,
    // Right main wing
    nose, leR, ridgeMidR,
    ridgeMidR, wingR, ridgeTailR,
    ridgeMidR, leR, wingR,
    // Left & right upturned winglets
    leL, wingL, tipL,
    leR, tipR, wingR,
  ];

  const positions = new Float32Array(tris.length * 3);
  for (let i = 0; i < tris.length; i++) {
    positions[i * 3] = tris[i][0];
    positions[i * 3 + 1] = tris[i][1];
    positions[i * 3 + 2] = tris[i][2];
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  // Non-indexed triangles give crisp flat-shaded origami fold facets
  geo.computeVertexNormals();
  return geo;
}

function buildDualContrailGeometry(): THREE.BufferGeometry {
  // Merge left & right wingtip contrail ribbons into a single geometry (1 draw call)
  const segments = 14;
  const length = 2.4;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cStart = new THREE.Color('#ffffff');
  const cEnd = new THREE.Color(ARCTIC_PALETTE.iceCyan);
  const tmpCol = new THREE.Color();
  const wingtips = [
    [-1.32, 0.22, 0.52],
    [1.32, 0.22, 0.52],
  ] as const;

  for (let w = 0; w < wingtips.length; w++) {
    const [ox, oy, oz] = wingtips[w];
    const baseVertex = w * (segments + 1) * 2;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const z = oz + t * length;
      const halfW = (1 - t) * 0.032 + 0.004;
      const y = oy + t * t * 0.06;

      positions.push(ox - halfW, y, z);
      positions.push(ox + halfW, y, z);

      tmpCol.copy(cStart).lerp(cEnd, t);
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);

      if (i < segments) {
        const row = baseVertex + i * 2;
        indices.push(row, row + 2, row + 1);
        indices.push(row + 1, row + 2, row + 3);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

export function OrigamiGliderMesh({
  scale = 0.56,
  velocityRef,
}: {
  scale?: number;
  velocityRef: React.MutableRefObject<number>;
}) {
  const geometry = useMemo(() => buildOrigamiDartGeometry(), []);
  const edgesGeo = useMemo(() => new THREE.EdgesGeometry(geometry, 10), [geometry]);
  const contrailGeo = useMemo(() => buildDualContrailGeometry(), []);

  const trailMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    return () => {
      geometry.dispose();
      edgesGeo.dispose();
      contrailGeo.dispose();
    };
  }, [geometry, edgesGeo, contrailGeo]);

  useFrame(() => {
    const speed = Math.abs(velocityRef.current || 0);
    const targetOpacity = THREE.MathUtils.clamp(0.42 + speed * 0.03, 0.42, 0.75);
    if (trailMatRef.current && Math.abs(trailMatRef.current.opacity - targetOpacity) > 0.005) {
      trailMatRef.current.opacity = targetOpacity;
    }
  });

  return (
    <group scale={scale}>
      {/* Lit matte cotton-paper origami body */}
      <mesh geometry={geometry}>
        <meshLambertMaterial
          color="#ffffff"
          emissive="#e8f6f8"
          emissiveIntensity={0.24}
          side={THREE.DoubleSide}
        />
      </mesh>
      <lineSegments geometry={edgesGeo}>
        <lineBasicMaterial color={ARCTIC_PALETTE.ink} transparent opacity={0.22} />
      </lineSegments>

      {/* Merged left & right wingtip contrail ribbons (single-pass draw) */}
      <mesh geometry={contrailGeo}>
        <meshBasicMaterial
          ref={trailMatRef}
          vertexColors
          transparent
          opacity={0.42}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
          forceSinglePass
        />
      </mesh>
    </group>
  );
}

export const ManeuveringOrigamiGlider = memo(function ManeuveringOrigamiGlider({
  corridor,
  scrollRef,
  scrollVelocityRef,
  reduceMotion,
}: {
  corridor: FlightCorridorData;
  scrollRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
  reduceMotion: boolean;
}) {
  const gliderRef = useRef<THREE.Group>(null);

  const currentBank = useRef(0);
  const currentPitch = useRef(0);
  const currentYaw = useRef(0);

  // Pre-allocated scratch objects (zero per-frame allocations)
  const gliderSample = useMemo(() => ({ x: 0, y: 0, dxDz: 0, dyDz: 0 }), []);
  const focusSample = useMemo(() => ({ x: 0, y: 0, dxDz: 0, dyDz: 0 }), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const clampedDelta = Math.min(delta, 0.1);
    const scrollZ = scrollRef.current || 0;
    const vel = scrollVelocityRef.current || 0;
    const time = state.clock.elapsedTime;
    const cam = state.camera;

    // Sample corridor at glider position and ahead at milestone focus distance
    sampleCorridorAtZ(corridor, 1.05 - scrollZ, gliderSample);
    sampleCorridorAtZ(corridor, -15.5 - scrollZ, focusSample);

    // Aerodynamic bank & yaw derived directly from airway curvature
    const curveBank = THREE.MathUtils.clamp(gliderSample.dxDz * 1.45, -0.38, 0.38);
    const curveYaw = THREE.MathUtils.clamp(-gliderSample.dxDz * 0.55, -0.22, 0.22);
    const velPitch = THREE.MathUtils.clamp(vel * 0.014, -0.16, 0.16);
    const curvePitch = THREE.MathUtils.clamp(gliderSample.dyDz * 0.85, -0.18, 0.18);

    const targetBank = curveBank;
    const targetPitch = curvePitch + velPitch;
    const targetYaw = curveYaw;

    currentBank.current = THREE.MathUtils.damp(currentBank.current, targetBank, 4.2, clampedDelta);
    currentPitch.current = THREE.MathUtils.damp(currentPitch.current, targetPitch, 4.2, clampedDelta);
    currentYaw.current = THREE.MathUtils.damp(currentYaw.current, targetYaw, 4.2, clampedDelta);

    // Camera smoothly tracks corridor between glider and upcoming milestone
    const camX = THREE.MathUtils.lerp(gliderSample.x, focusSample.x, 0.45);
    const camY = THREE.MathUtils.lerp(gliderSample.y, focusSample.y, 0.45) + 1.28;

    cam.position.x = THREE.MathUtils.damp(cam.position.x, camX, 5.0, clampedDelta);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, camY, 5.0, clampedDelta);
    cam.position.z = 4.2;

    lookTarget.set(focusSample.x, focusSample.y + 0.95, -15.5);
    cam.lookAt(lookTarget);
    cam.rotation.z += -currentBank.current * 0.18;

    if (gliderRef.current) {
      const idleY = reduceMotion ? 0 : Math.sin(time * 2.0) * 0.025;
      const idleX = reduceMotion ? 0 : Math.sin(time * 1.3) * 0.025;
      const idleRoll = reduceMotion ? 0 : Math.sin(time * 1.5) * 0.025;

      gliderRef.current.position.x = gliderSample.x + idleX;
      gliderRef.current.position.y = gliderSample.y + 0.52 + idleY;
      gliderRef.current.position.z = 1.05;

      gliderRef.current.rotation.x = currentPitch.current + 0.06;
      gliderRef.current.rotation.z = -currentBank.current + idleRoll;
      gliderRef.current.rotation.y = currentYaw.current;
    }
  });

  return (
    <group ref={gliderRef} position={[0, -0.03, 1.05]}>
      <OrigamiGliderMesh scale={0.56} velocityRef={scrollVelocityRef} />
    </group>
  );
});
