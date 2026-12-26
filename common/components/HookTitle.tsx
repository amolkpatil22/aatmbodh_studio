import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSansDevanagari';
import { THEMES, type ThemeName } from '../themes/palette';

const { fontFamily } = loadFont('normal', {
  weights: ['700', '800'],
  subsets: ['devanagari', 'latin'],
});

export interface HookTitleProps {
  text: string;
  eyebrow?: string;
  startSec?: number;
  endSec?: number;
  theme?: ThemeName;
}

export const HookTitle: React.FC<HookTitleProps> = ({
  text,
  eyebrow,
  startSec = 0,
  endSec = 4.5,
  theme = 'sacred-gold-indigo',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;
  const palette = THEMES[theme];

  if (currentSec < startSec || currentSec > endSec) {
    return null;
  }

  const localFrame = (currentSec - startSec) * fps;
  const remainingFrames = (endSec - currentSec) * fps;
  const fadeIn = interpolate(localFrame, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
  const fadeOut = interpolate(remainingFrames, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const opacity = Math.min(fadeIn, fadeOut);
  const translateY = interpolate(localFrame, [0, 10], [18, 0], { extrapolateRight: 'clamp' });

  return (
    <div
      style={{
        position: 'absolute',
        top: 300,
        left: 75,
        right: 140,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 12,
        opacity,
        transform: `translateY(${translateY}px)`,
        pointerEvents: 'none',
      }}
    >
      {eyebrow ? (
        <div
          style={{
            fontFamily,
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: 1.5,
            color: palette.goldBright,
            padding: '6px 18px',
            borderRadius: 999,
            border: `1px solid ${palette.captionBorder}`,
            backgroundColor: 'rgba(9, 11, 22, 0.55)',
          }}
        >
          {eyebrow}
        </div>
      ) : null}
      <div
        style={{
          fontFamily,
          fontSize: 58,
          fontWeight: 800,
          lineHeight: 1.25,
          color: palette.parchmentText,
          textShadow: '0 6px 26px rgba(0, 0, 0, 0.9), 0 0 18px rgba(212, 165, 58, 0.35)',
          textWrap: 'balance',
        }}
      >
        {text}
      </div>
    </div>
  );
};
