import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useCurrentFrame, useVideoConfig } from 'remotion';

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface EmberSpec {
  x: number;
  baseY: number;
  z: number;
  radius: number;
  speed: number;
  swayAmp: number;
  phase: number;
}

const GoldenEmbers: React.FC<{ count: number; color: string }> = ({ count, color }) => {
  const frame = useCurrentFrame();
  const embers = useMemo<EmberSpec[]>(() => {
    return Array.from({ length: count }, (_, i) => ({
      x: (pseudoRandom(i + 1) - 0.5) * 900,
      baseY: (pseudoRandom(i + 101) - 0.5) * 1600,
      z: (pseudoRandom(i + 201) - 0.5) * 260,
      radius: 2.2 + pseudoRandom(i + 301) * 3.8,
      speed: 0.8 + pseudoRandom(i + 401) * 1.4,
      swayAmp: 12 + pseudoRandom(i + 501) * 24,
      phase: pseudoRandom(i + 601) * Math.PI * 2,
    }));
  }, [count]);

  return (
    <group>
      {embers.map((ember, idx) => {
        const yRange = 1700;
        const rawY = ember.baseY + frame * ember.speed;
        const wrappedY = ((((rawY + yRange / 2) % yRange) + yRange) % yRange) - yRange / 2;
        const x = ember.x + Math.sin(frame * 0.03 + ember.phase) * ember.swayAmp;
        const pulse = 0.65 + 0.35 * Math.sin(frame * 0.08 + ember.phase);

        return (
          <mesh key={idx} position={[x, wrappedY, ember.z]} scale={[pulse, pulse, pulse]}>
            <sphereGeometry args={[ember.radius, 8, 8]} />
            <meshBasicMaterial color={color} transparent opacity={0.55} />
          </mesh>
        );
      })}
    </group>
  );
};

const MandalaRings: React.FC<{ primaryColor: string; accentColor: string; emberCount: number }> = ({
  primaryColor,
  accentColor,
  emberCount,
}) => {
  const frame = useCurrentFrame();
  const rotZ = frame * 0.008;
  const pulse = 1 + Math.sin(frame * 0.06) * 0.04;

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[180, 240, 320]} intensity={1.6} color="#FFF0C2" />
      <pointLight position={[0, 120, 260]} intensity={2.2} color={accentColor} />
      <group scale={[pulse, pulse, 1]}>
        <mesh rotation={[0, 0, rotZ]}>
          <torusGeometry args={[210, 4, 16, 96]} />
          <meshStandardMaterial
            color={primaryColor}
            emissive="#7A5612"
            emissiveIntensity={0.65}
            metalness={0.35}
            roughness={0.28}
          />
        </mesh>
        <mesh rotation={[0.35, -rotZ * 0.7, -rotZ]}>
          <torusGeometry args={[165, 2.5, 16, 8]} />
          <meshStandardMaterial
            color={accentColor}
            emissive="#8A5A10"
            emissiveIntensity={0.55}
            metalness={0.25}
            roughness={0.3}
          />
        </mesh>
      </group>
      {emberCount > 0 ? <GoldenEmbers count={emberCount} color={accentColor} /> : null}
    </>
  );
};

export interface SacredGeometry3DProps {
  primaryColor?: string;
  accentColor?: string;
  emberCount?: number;
}

export const SacredGeometry3D: React.FC<SacredGeometry3DProps> = ({
  primaryColor = '#D4A53A',
  accentColor = '#F6C96A',
  emberCount = 24,
}) => {
  const { width, height } = useVideoConfig();

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ fov: 50, position: [0, 0, 720] }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <MandalaRings
        primaryColor={primaryColor}
        accentColor={accentColor}
        emberCount={emberCount}
      />
    </ThreeCanvas>
  );
};
