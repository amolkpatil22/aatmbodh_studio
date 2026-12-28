import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, FONTS } from '../theme';

interface SeesawProps {
  leftLabel: string;
  rightLabel: string;
  tiltDeg: number;
  startSec: number;
}

export const Seesaw: React.FC<SeesawProps> = ({
  leftLabel,
  rightLabel,
  tiltDeg,
  startSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = Math.min(1, Math.max(0, (frame / fps - startSec) / 1.4));
  const angle = interpolate(Easing.inOut(Easing.cubic)(progress), [0, 1], [0, tiltDeg]);

  return (
    <svg viewBox="0 0 900 420" width="100%" height="100%">
      {/* Pivot A-frame */}
      <polygon points="450,180 390,360 510,360" fill="#6F4C2F" />
      <circle cx="450" cy="180" r="18" fill={BRAND.goldMain} />

      {/* Beam */}
      <g transform={`translate(450, 180) rotate(${angle})`}>
        <rect x="-320" y="-12" width="640" height="24" rx="12" fill="#8C6239" />
        {/* Left badge */}
        <g transform="translate(-260, -78)">
          <rect x="-105" y="0" width="210" height="58" rx="14" fill="#1F567D" stroke={BRAND.goldLight} strokeWidth={3} />
          <text
            x="0"
            y="38"
            textAnchor="middle"
            fill={BRAND.cream}
            fontFamily={FONTS.body}
            fontWeight="800"
            fontSize="28"
          >
            {leftLabel}
          </text>
        </g>
        {/* Right badge */}
        <g transform="translate(260, -78)">
          <rect x="-105" y="0" width="210" height="58" rx="14" fill="#8F2D33" stroke={BRAND.goldLight} strokeWidth={3} />
          <text
            x="0"
            y="38"
            textAnchor="middle"
            fill={BRAND.cream}
            fontFamily={FONTS.body}
            fontWeight="800"
            fontSize="28"
          >
            {rightLabel}
          </text>
        </g>
      </g>
    </svg>
  );
};
