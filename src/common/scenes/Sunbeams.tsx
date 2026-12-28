import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

export const Sunbeams: React.FC<{ color?: string; opacity?: number }> = ({
  color = '#FFE9A8',
  opacity = 0.14,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const rot = Math.sin(t * 0.25) * 3.5;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
        style={{ transform: `rotate(${rot}deg) scale(1.2)`, opacity }}
      >
        {[-320, -180, -40, 100, 240, 380].map((offset, i) => (
          <polygon
            key={i}
            points={`${480 + offset},-100 ${545 + offset},-100 ${290 + offset * 1.4},1100 ${170 + offset * 1.4},1100`}
            fill={color}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
