import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSansDevanagari';
import { THEMES, type ThemeName } from '../themes/palette';

const { fontFamily } = loadFont('normal', {
  weights: ['600', '700', '800'],
  subsets: ['devanagari', 'latin'],
});

export interface ScripturePlaqueProps {
  source: string;
  shloka: string;
  meaning?: string;
  top?: number;
  startSec?: number;
  endSec?: number;
  theme?: ThemeName;
  useParallaxAttr?: boolean;
}

/**
 * Centered parchment gold-leaf relief scripture plaque.
 * When startSec/endSec are omitted, GSAP ([data-parallax="plaque"]) owns animation.
 * When startSec/endSec are set, Remotion interpolate() owns fade/slide and disables
 * data-parallax="plaque" so inline styles and GSAP never conflict.
 */
export const ScripturePlaque: React.FC<ScripturePlaqueProps> = ({
  source,
  shloka,
  meaning,
  top = 600,
  startSec,
  endSec,
  theme = 'sacred-gold-indigo',
  useParallaxAttr = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = THEMES[theme];
  const hasWindow = startSec !== undefined || endSec !== undefined;

  let timedStyle: React.CSSProperties = {};
  if (hasWindow) {
    const currentSec = frame / fps;
    const windowStart = startSec ?? 0;
    const windowEnd = endSec ?? Number.POSITIVE_INFINITY;
    if (currentSec < windowStart || currentSec > windowEnd) {
      return null;
    }

    const localFrame = (currentSec - windowStart) * fps;
    const fadeIn = interpolate(localFrame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
    const fadeOut = Number.isFinite(windowEnd)
      ? interpolate((windowEnd - currentSec) * fps, [0, 10], [0, 1], { extrapolateRight: 'clamp' })
      : 1;
    const translateY = interpolate(localFrame, [0, 12], [18, 0], { extrapolateRight: 'clamp' });

    timedStyle = {
      opacity: Math.min(fadeIn, fadeOut),
      transform: `translateY(${translateY}px)`,
    };
  }

  return (
    <div
      data-parallax={!hasWindow && useParallaxAttr ? 'plaque' : undefined}
      style={{
        position: 'absolute',
        top,
        left: 80,
        right: 145,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 16,
        padding: '30px 32px',
        borderRadius: 24,
        background:
          'linear-gradient(160deg, rgba(247, 232, 198, 0.14) 0%, rgba(18, 16, 28, 0.86) 55%, rgba(9, 11, 22, 0.94) 100%)',
        border: `2px solid ${palette.gold}`,
        boxShadow: '0 22px 60px rgba(0, 0, 0, 0.65), inset 0 0 28px rgba(246, 201, 106, 0.12)',
        pointerEvents: 'none',
        ...timedStyle,
      }}
    >
      <div
        style={{
          fontFamily,
          fontSize: 28,
          fontWeight: 700,
          color: palette.goldBright,
          letterSpacing: 0.8,
        }}
      >
        {source}
      </div>
      <div
        style={{
          width: 140,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${palette.goldBright}, transparent)`,
        }}
      />
      <div
        style={{
          fontFamily,
          fontSize: 44,
          fontWeight: 800,
          lineHeight: 1.48,
          color: palette.parchmentText,
          textShadow: '0 3px 16px rgba(0, 0, 0, 0.85)',
          textWrap: 'balance',
        }}
      >
        {shloka}
      </div>
      {meaning ? (
        <div
          style={{
            fontFamily,
            fontSize: 30,
            fontWeight: 600,
            lineHeight: 1.42,
            color: 'rgba(255, 248, 231, 0.88)',
            textWrap: 'balance',
          }}
        >
          {meaning}
        </div>
      ) : null}
    </div>
  );
};
