import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

interface ParticlesProps {
  kind: 'none' | 'fireflies' | 'dust' | 'leaves' | 'stars' | 'golden_sparks';
  color?: string;
  count?: number;
}

const pseudo = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

export const Particles: React.FC<ParticlesProps> = ({
  kind,
  color = '#FFE39B',
  count = 26,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (kind === 'none') return null;

  const t = frame / fps;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        {Array.from({ length: count }).map((_, i) => {
          const rx = pseudo(i * 3.1 + 1) * 1000;
          const ry = pseudo(i * 7.3 + 2) * 1000;
          const speed = 16 + pseudo(i * 2.9 + 5) * 32;
          const size = 2.5 + pseudo(i * 5.7 + 9) * 5;

          if (kind === 'stars') {
            const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * (1 + pseudo(i) * 2) + i));
            return (
              <circle key={i} cx={rx} cy={ry * 0.58} r={size * 0.55} fill="#FFF7DA" opacity={tw} />
            );
          }

          if (kind === 'leaves') {
            const y = (ry + t * speed * 1.4) % 1080 - 40;
            const x = rx + Math.sin(t * 1.5 + i) * 38;
            const rot = (t * 45 + i * 35) % 360;
            return (
              <ellipse
                key={i}
                cx={x}
                cy={y}
                rx={size * 1.9}
                ry={size * 0.9}
                fill="#5A8C55"
                opacity={0.72}
                transform={`rotate(${rot}, ${x}, ${y})`}
              />
            );
          }

          const y = 1040 - ((ry + t * speed) % 1080);
          const x = rx + Math.sin(t * 1.1 + i * 1.7) * 24;
          const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i));
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={kind === 'fireflies' ? size * 1.25 : size * 0.85}
              fill={color}
              opacity={pulse * (kind === 'dust' ? 0.45 : 0.85)}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
