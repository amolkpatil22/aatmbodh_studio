import React from 'react';
import { AbsoluteFill } from 'remotion';
import { MOOD_PALETTES } from '../theme';
import type { VisualMood } from '../../types/episode';

export const SkyBackdrop: React.FC<{ mood: VisualMood }> = ({ mood }) => {
  const p = MOOD_PALETTES[mood];
  const gradId = `sky-${mood}`;
  const sunId = `sun-${mood}`;

  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skyTop} />
            <stop offset="52%" stopColor={p.skyMid} />
            <stop offset="100%" stopColor={p.skyBottom} />
          </linearGradient>
          <radialGradient id={sunId} cx="50%" cy="46%" r="34%">
            <stop offset="0%" stopColor={p.sun} stopOpacity={0.95} />
            <stop offset="30%" stopColor={p.sun} stopOpacity={0.38} />
            <stop offset="100%" stopColor={p.sun} stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect width="1000" height="1000" fill={`url(#${gradId})`} />
        <rect width="1000" height="1000" fill={`url(#${sunId})`} />
        {!p.dark && <circle cx="500" cy="465" r="88" fill={p.sun} opacity={0.85} />}
      </svg>
    </AbsoluteFill>
  );
};
