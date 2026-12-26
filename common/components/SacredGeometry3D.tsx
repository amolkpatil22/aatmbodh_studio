import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useCurrentFrame, useVideoConfig } from 'remotion';

const MandalaRings: React.FC = () => {
  const frame = useCurrentFrame();
  const rotZ = frame * 0.008;
  const pulse = 1 + Math.sin(frame * 0.06) * 0.04;

  return (
    <group scale={[pulse, pulse, 1]}>
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 120, 260]} intensity={1.8} color="#F6C96A" />
      <mesh rotation={[0, 0, rotZ]}>
        <torusGeometry args={[210, 4, 16, 96]} />
        <meshStandardMaterial color="#D4A53A" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh rotation={[0.35, -rotZ * 0.7, -rotZ]}>
        <torusGeometry args={[165, 2.5, 16, 8]} />
        <meshStandardMaterial color="#F2D185" emissive="#8A5A10" emissiveIntensity={0.45} />
      </mesh>
    </group>
  );
};

export const SacredGeometry3D: React.FC = () => {
  const { width, height } = useVideoConfig();

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ fov: 50, position: [0, 0, 720] }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <MandalaRings />
    </ThreeCanvas>
  );
};
