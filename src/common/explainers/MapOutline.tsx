import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, FONTS } from '../theme';

interface MapOutlineProps {
  label: string;
  sublabel?: string;
  startSec: number;
  pinX?: number;
  pinY?: number;
}

/**
 * Stylized SVG stroke-draw map outline (inspired by iconic Rajasthan beacon reveal).
 */
export const MapOutline: React.FC<MapOutlineProps> = ({
  label,
  sublabel,
  startSec,
  pinX = 0.54,
  pinY = 0.44,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const elapsed = Math.max(0, frame / fps - startSec);
  const draw = Easing.inOut(Easing.cubic)(Math.min(1, elapsed / 1.5));
  const fillOpacity = interpolate(elapsed, [1.2, 2.0], [0, 0.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pulse = (elapsed * 1.4) % 1;
  const px = pinX * 600;
  const py = pinY * 520;

  // Stylized polygon silhouette (swap path in episodes/*/custom/ for exact state borders)
  const pathD =
    'M 210 110 L 310 70 L 385 118 L 460 185 L 495 245 L 420 295 L 445 360 L 365 425 L 285 410 L 230 355 L 155 310 L 120 230 L 155 165 Z';
  const totalLen = 1500;

  return (
    <svg viewBox="0 0 600 560" width="100%" height="100%">
      <path
        d={pathD}
        fill={BRAND.goldMain}
        fillOpacity={fillOpacity}
        stroke={BRAND.goldLight}
        strokeWidth={6}
        strokeLinejoin="round"
        strokeDasharray={totalLen}
        strokeDashoffset={totalLen * (1 - draw)}
      />
      {elapsed > 1.0 && (
        <g transform={`translate(${px}, ${py})`}>
          <circle r={12 + pulse * 44} fill="none" stroke={BRAND.goldLight} strokeWidth={3} opacity={1 - pulse} />
          <circle r={11} fill={BRAND.goldLight} />
          <circle r={5} fill={BRAND.tealDeep} />
        </g>
      )}
      <text
        x="300"
        y="482"
        textAnchor="middle"
        fill={BRAND.goldLight}
        fontFamily={FONTS.display}
        fontSize="52"
        opacity={Math.min(1, elapsed / 0.8)}
      >
        {label}
      </text>
      {sublabel && (
        <text
          x="300"
          y="526"
          textAnchor="middle"
          fill={BRAND.cream}
          fontFamily={FONTS.body}
          fontWeight="700"
          fontSize="26"
          letterSpacing={4}
          opacity={Math.min(1, elapsed / 1.0)}
        >
          {sublabel}
        </text>
      )}
    </svg>
  );
};
